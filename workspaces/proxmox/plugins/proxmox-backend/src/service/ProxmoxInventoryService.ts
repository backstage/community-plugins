/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
import { Entity } from '@backstage/catalog-model';
import { CatalogService } from '@backstage/plugin-catalog-node';
import {
  PROXMOX_INSTANCE_ANNOTATION,
  PROXMOX_NODE_ANNOTATION,
  PROXMOX_POOL_ANNOTATION,
  PROXMOX_TAG_ANNOTATION,
  PROXMOX_VMID_ANNOTATION,
  ProxmoxEntityDetails,
  ProxmoxInventory,
  ProxmoxInventoryGuest,
  ProxmoxInventoryInstance,
  ProxmoxInventoryNode,
  ProxmoxInventoryStorage,
  ProxmoxNodeSummary,
} from '@backstage-community/plugin-proxmox-common';
import {
  indexEntityLinks,
  NO_ENTITY_LINKS,
  ProxmoxEntityLinks,
  ProxmoxInstanceIdentity,
} from './entityLinks';
import {
  ProxmoxClient,
  SelectedProxmoxConnection,
} from '@backstage-community/plugin-proxmox-node';
import {
  detailsBase,
  guestSummary,
  isGuest,
  nodeSummary,
  NodeStatus,
  ProxmoxDetailsService,
  ProxmoxResource,
  usage,
} from './ProxmoxDetailsService';
import {
  NOT_BACKED_UP_PATH,
  NotBackedUpEntry,
} from './ProxmoxGuestProtectionService';
import { ProxmoxTarget } from './resolveTarget';

type InstanceInventory = {
  instance: ProxmoxInventoryInstance;
  nodes: ProxmoxInventoryNode[];
  storages: ProxmoxInventoryStorage[];
  guests: ProxmoxInventoryGuest[];
};

/**
 * The storages of an instance. Every node reports a shared storage; it is
 * listed once, with all of them.
 */
export function storagesOf(
  connection: SelectedProxmoxConnection,
  resources: ProxmoxResource[],
): ProxmoxInventoryStorage[] {
  const storages = new Map<
    string,
    ProxmoxInventoryStorage & { statuses: Set<string> }
  >();
  for (const resource of resources) {
    if (resource.type !== 'storage' || !resource.storage || !resource.node) {
      continue;
    }
    const shared = Boolean(resource.shared);
    const key = shared
      ? resource.storage
      : `${resource.node}/${resource.storage}`;
    const status = resource.status || 'unknown';
    const size = usage(resource.disk, resource.maxdisk);
    const known = storages.get(key);
    if (known) {
      known.nodes.push(resource.node);
      known.statuses.add(status);
      known.usage ??= size;
      continue;
    }
    storages.set(key, {
      ...detailsBase(
        connection,
        `storage/${resource.node}/${resource.storage}`,
      ),
      storage: resource.storage,
      nodes: [resource.node],
      shared,
      ...(resource.plugintype ? { type: resource.plugintype } : {}),
      content: (resource.content ?? '')
        .split(',')
        .map(kind => kind.trim())
        .filter(Boolean)
        .sort(),
      status,
      ...(size ? { usage: size } : {}),
      statuses: new Set([status]),
    });
  }
  return [...storages.values()]
    .map(({ statuses, ...storage }) => ({
      ...storage,
      nodes: storage.nodes.sort((a, b) => a.localeCompare(b)),
      // Available on one node and not on another.
      status: statuses.size > 1 ? 'partly available' : storage.status,
    }))
    .sort(
      (a, b) =>
        a.storage.localeCompare(b.storage) ||
        a.nodes[0].localeCompare(b.nodes[0]),
    );
}

/** How many nodes are asked for their own figures at a time. */
const NODE_STATUS_BATCH = 6;

/**
 * Fills in the usage of the nodes the cluster says nothing about. That
 * happens where the cluster does not know the state of a node although the
 * node answers, for example with a token that may not see it there. Such a
 * node is asked itself, as its own page does, and one that answers is
 * online whatever the cluster knows. A node that reports figures and a
 * status is not asked, so a healthy cluster costs no request more, and a node that
 * does not answer stays as the cluster reported it.
 */
async function fillNodeFigures(
  client: ProxmoxClient,
  nodes: ProxmoxNodeSummary[],
): Promise<void> {
  const silent = nodes.filter(
    node =>
      node.status !== 'offline' &&
      (node.status === 'unknown' ||
        (node.cpu === undefined && node.memory === undefined)),
  );
  for (let at = 0; at < silent.length; at += NODE_STATUS_BATCH) {
    await Promise.all(
      silent.slice(at, at + NODE_STATUS_BATCH).map(async node => {
        const status = await client
          .get<NodeStatus>(`/nodes/${encodeURIComponent(node.node)}/status`)
          .catch(() => undefined);
        if (!status) {
          return;
        }
        // The cluster does not know, but the node answered for itself.
        if (node.status === 'unknown') {
          node.status = 'online';
        }
        node.cpu = status.cpu ?? node.cpu;
        node.cpus = status.cpuinfo?.cpus ?? node.cpus;
        node.memory =
          usage(status.memory?.used, status.memory?.total) ?? node.memory;
        node.disk =
          usage(status.rootfs?.used, status.rootfs?.total) ?? node.disk;
        node.uptime = status.uptime ?? node.uptime;
      }),
    );
  }
}

/**
 * The usage of an instance: its nodes taken together, and all its storages,
 * a shared one counted once. What no node reports is left out.
 */
export function aggregateUsage(
  nodes: Array<Pick<ProxmoxInventoryNode, 'cpu' | 'cpus' | 'memory'>>,
  resources: ProxmoxResource[],
): Pick<ProxmoxInventoryInstance, 'cpu' | 'cpus' | 'memory' | 'storage'> {
  const result: ReturnType<typeof aggregateUsage> = {};

  const withCpu = nodes.filter(
    node => typeof node.cpu === 'number' && node.cpus,
  );
  if (withCpu.length) {
    result.cpus = withCpu.reduce((sum, node) => sum + node.cpus!, 0);
    result.cpu =
      withCpu.reduce((sum, node) => sum + node.cpu! * node.cpus!, 0) /
      result.cpus;
  }

  const total = (usages: Array<{ used: number; total: number }>) =>
    usages.length
      ? usages.reduce(
          (sum, item) => ({
            used: sum.used + item.used,
            total: sum.total + item.total,
          }),
          { used: 0, total: 0 },
        )
      : undefined;
  result.memory = total(
    nodes.flatMap(node => (node.memory ? [node.memory] : [])),
  );

  const storages = new Map<string, { used: number; total: number }>();
  for (const resource of resources) {
    const size = usage(resource.disk, resource.maxdisk);
    if (resource.type === 'storage' && resource.storage && size) {
      const key = resource.shared
        ? resource.storage
        : `${resource.node}/${resource.storage}`;
      if (!storages.has(key)) {
        storages.set(key, size);
      }
    }
  }
  result.storage = total([...storages.values()]);

  return Object.fromEntries(
    Object.entries(result).filter(([, value]) => value !== undefined),
  );
}

/**
 * Reads what all configured Proxmox connections contain, and the details of
 * any single object, independent of the catalog. Only issues read requests.
 */
export class ProxmoxInventoryService {
  constructor(
    private readonly options: {
      /** The connections available to the plugin. */
      instances: ProxmoxInstanceIdentity[];
      details: ProxmoxDetailsService;
      catalog: CatalogService;
      logger: LoggerService;
      /**
       * How long what was read from Proxmox is kept and shared between
       * callers, in milliseconds. Nothing is kept when left out or zero.
       */
      cacheTtlMs?: number;
      /** The clock of the cache; overridable so tests do not have to wait. */
      now?: () => number;
    },
  ) {}

  /**
   * What was read from each connection, and when the read was started. The
   * promise is kept, so that callers who arrive during a read share it.
   */
  private readonly kept = new Map<
    string,
    { since: number; read: Promise<InstanceInventory> }
  >();

  /**
   * Forgets what was read from Proxmox, so that the next caller reads
   * again: for when something is known to have changed.
   */
  forget(): void {
    this.kept.clear();
  }

  async getInventory(
    credentials: BackstageCredentials,
    options?: { fresh?: boolean },
  ): Promise<ProxmoxInventory> {
    return (await this.getInventoryWithEntities(credentials, options))
      .inventory;
  }

  /**
   * The inventory, and the catalog entities with Proxmox annotations it was
   * linked to; none when the catalog could not be asked.
   */
  async getInventoryWithEntities(
    credentials: BackstageCredentials,
    options?: {
      /** Reads from Proxmox whatever is kept, and keeps the new answer. */
      fresh?: boolean;
    },
  ): Promise<{ inventory: ProxmoxInventory; entities: Entity[] }> {
    const [{ links, entities, catalogError }, perInstance] = await Promise.all([
      this.entityLinks(credentials),
      Promise.all(
        this.options.instances.map(instance =>
          this.sharedRead(instance, options?.fresh),
        ),
      ),
    ]);

    const inventory: ProxmoxInventory = {
      instances: [],
      nodes: [],
      storages: [],
      guests: [],
    };
    for (const { instance, nodes, storages, guests } of perInstance) {
      const host = instance.instance;
      inventory.instances.push({
        ...instance,
        entityRefs: links.forInstance(host),
      });
      inventory.nodes.push(
        ...nodes.map(node => ({
          ...node,
          entityRefs: links.forNode(host, node.node),
        })),
      );
      // What is kept is shared between callers and not handed out.
      inventory.storages.push(...storages.map(storage => ({ ...storage })));
      inventory.guests.push(
        ...guests.map(guest => {
          const entityRefs = links.forGuest(host, guest);
          return {
            ...guest,
            entityRefs,
            ownerRefs: links.ownersOf(entityRefs),
          };
        }),
      );
    }
    if (catalogError) {
      inventory.catalogError = catalogError;
    }
    return { inventory, entities };
  }

  /**
   * Reads the details of the instance, node or guest named by the target, and
   * the catalog entities that refer to it.
   */
  async getDetails(
    target: ProxmoxTarget & { instance: string },
    credentials: BackstageCredentials,
  ): Promise<ProxmoxEntityDetails> {
    const details = await this.options.details.getDetailsOf(target);
    const { links } = await this.entityLinks(credentials);

    let entityRefs: string[];
    if (details.type === 'instance') {
      entityRefs = links.forInstance(details.instance);
    } else if (details.type === 'node') {
      entityRefs = links.forNode(details.instance, details.node);
    } else if (details.type === 'guests') {
      // The inventory addresses single resources; a group has no page.
      entityRefs = [];
    } else {
      entityRefs = links.forGuest(details.instance, details);
    }
    return { ...details, entityRefs };
  }

  /**
   * What Proxmox says about one connection: read now, or what was read a
   * moment ago for whoever asked. The connection's own token reads it, so
   * the answer is the same for every caller; what a caller may see of it is
   * decided afterwards, per request.
   */
  private sharedRead(
    identity: ProxmoxInstanceIdentity,
    fresh?: boolean,
  ): Promise<InstanceInventory> {
    const ttl = this.options.cacheTtlMs ?? 0;
    if (ttl <= 0) {
      return this.readInstance(identity);
    }
    const now = (this.options.now ?? Date.now)();
    const kept = this.kept.get(identity.host);
    if (kept && !fresh && now - kept.since < ttl) {
      return kept.read;
    }
    const read = this.readInstance(identity);
    const entry = { since: now, read };
    this.kept.set(identity.host, entry);
    // An instance that could not be read is asked again by the next caller.
    read.then(result => {
      if (result.instance.error && this.kept.get(identity.host) === entry) {
        this.kept.delete(identity.host);
      }
    });
    return read;
  }

  /** One connection; a failure is reported in its entry instead of thrown. */
  private async readInstance(
    identity: ProxmoxInstanceIdentity,
  ): Promise<InstanceInventory> {
    const empty = {
      connectionTitle: identity.title,
      instance: identity.host,
      webUrl: `https://${identity.host}`,
      nodeCount: 0,
      onlineNodeCount: 0,
      vmCount: 0,
      containerCount: 0,
      entityRefs: [],
    };

    try {
      const { connection, client } = await this.options.details.connect(
        identity.host,
      );
      const base = detailsBase(connection);

      const [resources, version, clusterStatus, notBackedUp] =
        await Promise.all([
          client.get<ProxmoxResource[]>('/cluster/resources'),
          client.get<{ version?: string }>('/version'),
          // Needs Sys.Audit; the cluster name is not worth failing for.
          client
            .get<Array<{ type?: string; name?: string }>>('/cluster/status')
            .catch(() => undefined),
          // Needs Sys.Audit as well; without it the coverage is not known.
          client
            .get<NotBackedUpEntry[]>(NOT_BACKED_UP_PATH)
            .then(entries => new Set((entries ?? []).map(e => Number(e.vmid))))
            .catch(() => undefined),
        ]);

      const nodes = (resources ?? [])
        .filter(resource => resource.type === 'node' && resource.node)
        .map(resource => ({
          ...nodeSummary(resource),
          ...base,
          entityRefs: [],
        }))
        .sort((a, b) => a.node.localeCompare(b.node));
      await fillNodeFigures(client, nodes);
      const guests = (resources ?? [])
        .filter(isGuest)
        .map(resource => ({
          ...guestSummary(resource),
          ...base,
          uptime: resource.uptime,
          ...(resource.maxdisk ? { diskSize: resource.maxdisk } : {}),
          // Templates are not meant to be backed up by a schedule.
          ...(notBackedUp && !resource.template
            ? { backupJob: !notBackedUp.has(Number(resource.vmid)) }
            : {}),
          entityRefs: [],
        }))
        .sort((a, b) => a.vmid - b.vmid);

      return {
        instance: {
          ...empty,
          ...base,
          version: version?.version,
          clusterName: clusterStatus?.find(entry => entry.type === 'cluster')
            ?.name,
          nodeCount: nodes.length,
          onlineNodeCount: nodes.filter(node => node.status === 'online')
            .length,
          vmCount: guests.filter(guest => guest.type === 'vm').length,
          containerCount: guests.filter(guest => guest.type === 'container')
            .length,
          ...aggregateUsage(nodes, resources ?? []),
        },
        nodes,
        storages: storagesOf(connection, resources ?? []),
        guests,
      };
    } catch (error) {
      // The client has already removed secrets from its messages.
      return {
        instance: {
          ...empty,
          error: {
            name: (error as Error).name ?? 'Error',
            message: (error as Error).message ?? String(error),
          },
        },
        nodes: [],
        storages: [],
        guests: [],
      };
    }
  }

  /**
   * Asks the catalog, as the caller, for the entities with Proxmox
   * annotations. The catalog must not be able to take the inventory down, so
   * a failure only costs the links.
   */
  private async entityLinks(credentials: BackstageCredentials): Promise<{
    links: ProxmoxEntityLinks;
    entities: Entity[];
    catalogError?: string;
  }> {
    try {
      const { items } = await this.options.catalog.getEntities(
        {
          filter: [
            PROXMOX_INSTANCE_ANNOTATION,
            PROXMOX_NODE_ANNOTATION,
            PROXMOX_VMID_ANNOTATION,
            PROXMOX_TAG_ANNOTATION,
            PROXMOX_POOL_ANNOTATION,
          ].map(annotation => ({
            [`metadata.annotations.${annotation}`]: CATALOG_FILTER_EXISTS,
          })),
          fields: [
            'kind',
            'metadata.namespace',
            'metadata.name',
            'metadata.annotations',
            // For the owners of the guests the entities refer to.
            'spec.owner',
            'relations',
          ],
        },
        { credentials },
      );
      return {
        links: indexEntityLinks(items, this.options.instances),
        entities: items,
      };
    } catch (error) {
      this.options.logger.warn(
        `Could not look up the catalog entities of Proxmox resources: ${error}`,
      );
      return {
        links: NO_ENTITY_LINKS,
        entities: [],
        catalogError: `The catalog could not be asked which entities refer to these resources: ${
          (error as Error).message ?? error
        }`,
      };
    }
  }
}
