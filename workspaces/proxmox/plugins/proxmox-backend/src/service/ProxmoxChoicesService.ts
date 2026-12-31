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
import {
  ProxmoxInventory,
  ProxmoxInventoryPool,
  ProxmoxOsTemplate,
  ProxmoxOsTemplateList,
  ProxmoxPoolList,
  ProxmoxUnavailable,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxPermissionResource } from '@backstage-community/plugin-proxmox-node';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';
import { ProxmoxInstanceIdentity } from './entityLinks';
import { ProxmoxInventoryService } from './ProxmoxInventoryService';

/** What holds container templates, as Proxmox names the content. */
const TEMPLATE_CONTENT = 'vztmpl';

type Read<T> = { items: T[]; unavailable: ProxmoxUnavailable[] };

const errorOf = (error: unknown) => ({
  name: (error as Error).name ?? 'Error',
  message: (error as Error).message ?? String(error),
});

const byText =
  <T>(...keys: Array<(item: T) => string>) =>
  (a: T, b: T) => {
    for (const key of keys) {
      const order = key(a).localeCompare(key(b));
      if (order !== 0) {
        return order;
      }
    }
    return 0;
  };

/**
 * The pools without those the caller may not see, marked as limited. An
 * instance that could not be read is named when the caller may see it.
 */
export function filterPools(
  list: ProxmoxPoolList,
  allows: (resource: ProxmoxPermissionResource) => boolean,
): ProxmoxPoolList {
  return {
    limited: true,
    pools: list.pools.filter(({ instance, pool }) =>
      allows({ kind: 'pool', instance, pool, tags: [] }),
    ),
    unavailable: list.unavailable.filter(({ instance }) =>
      allows({ kind: 'instance', instance, tags: [] }),
    ),
  };
}

/**
 * The container templates on the storages the caller may see, marked as
 * limited.
 */
export function filterOsTemplates(
  list: ProxmoxOsTemplateList,
  allows: (resource: ProxmoxPermissionResource) => boolean,
): ProxmoxOsTemplateList {
  const seen = ({
    instance,
    storage,
  }: {
    instance: string;
    storage?: string;
  }) =>
    allows(
      storage
        ? { kind: 'storage', instance, storage, tags: [] }
        : { kind: 'instance', instance, tags: [] },
    );
  return {
    limited: true,
    templates: list.templates.filter(seen),
    unavailable: list.unavailable.filter(seen),
  };
}

/**
 * What a form offers to choose from and the inventory does not list: the
 * resource pools, and the container templates on the storages.
 *
 * The token of a connection reads both, so the answer is the same for every
 * caller, and is kept for as long as the inventory is.
 */
export class ProxmoxChoicesService {
  constructor(
    private readonly options: {
      /** The connections available to the plugin. */
      instances: ProxmoxInstanceIdentity[];
      details: ProxmoxDetailsService;
      /** Names the storages that hold templates, and the nodes to ask. */
      inventory: ProxmoxInventoryService;
      logger: LoggerService;
      /** How long an answer is kept, in milliseconds; not when left out. */
      cacheTtlMs?: number;
      /** The clock of the cache; overridable so tests do not have to wait. */
      now?: () => number;
    },
  ) {}

  private readonly kept = new Map<
    string,
    { since: number; read: Promise<Read<unknown>> }
  >();

  /** Forgets what was read, for when something is known to have changed. */
  forget(): void {
    this.kept.clear();
  }

  /** The resource pools of all connections, by connection and id. */
  async getPools(): Promise<ProxmoxPoolList> {
    const reads = await Promise.all(
      this.options.instances.map(identity =>
        this.shared(`pools:${identity.host}`, () => this.readPools(identity)),
      ),
    );
    return {
      pools: reads
        .flatMap(read => read.items)
        .sort(
          byText(
            pool => pool.connectionTitle,
            pool => pool.pool,
          ),
        ),
      unavailable: reads.flatMap(read => read.unavailable),
    };
  }

  /**
   * The container templates of all connections, by connection, storage and
   * name. The credentials are for the inventory, which names the storages.
   */
  async getOsTemplates(
    credentials: BackstageCredentials,
  ): Promise<ProxmoxOsTemplateList> {
    const inventory = await this.options.inventory.getInventory(credentials);
    const reads = await Promise.all(
      this.options.instances.map(identity =>
        this.shared(`templates:${identity.host}`, () =>
          this.readOsTemplates(identity, inventory),
        ),
      ),
    );
    return {
      templates: reads
        .flatMap(read => read.items)
        .sort(
          byText(
            template => template.connectionTitle,
            template => template.storage,
            template => template.name,
          ),
        ),
      unavailable: reads.flatMap(read => read.unavailable),
    };
  }

  /** Read now, or what was read a moment ago for whoever asked. */
  private shared<T>(
    key: string,
    read: () => Promise<Read<T>>,
  ): Promise<Read<T>> {
    const ttl = this.options.cacheTtlMs ?? 0;
    if (ttl <= 0) {
      return read();
    }
    const now = (this.options.now ?? Date.now)();
    const kept = this.kept.get(key);
    if (kept && now - kept.since < ttl) {
      return kept.read as Promise<Read<T>>;
    }
    const reading = read();
    const entry = { since: now, read: reading };
    this.kept.set(key, entry);
    // What could not be read in full is asked again by the next caller.
    reading.then(result => {
      if (result.unavailable.length > 0 && this.kept.get(key) === entry) {
        this.kept.delete(key);
      }
    });
    return reading;
  }

  /** One connection; a failure is reported instead of thrown. */
  private async readPools(
    identity: ProxmoxInstanceIdentity,
  ): Promise<Read<ProxmoxInventoryPool>> {
    const where = { connectionTitle: identity.title, instance: identity.host };
    try {
      const { client } = await this.options.details.connect(identity.host);
      const pools =
        (await client.get<Array<{ poolid?: string; comment?: string }>>(
          '/pools',
        )) ?? [];
      return {
        items: pools.flatMap(({ poolid, comment }) =>
          poolid
            ? [{ ...where, pool: poolid, ...(comment ? { comment } : {}) }]
            : [],
        ),
        unavailable: [],
      };
    } catch (error) {
      // The client has already removed secrets from its messages.
      return { items: [], unavailable: [{ ...where, error: errorOf(error) }] };
    }
  }

  /**
   * The templates of one connection: every storage that holds templates is
   * asked once, a shared one on one of its nodes.
   */
  private async readOsTemplates(
    identity: ProxmoxInstanceIdentity,
    inventory: ProxmoxInventory,
  ): Promise<Read<ProxmoxOsTemplate>> {
    const where = { connectionTitle: identity.title, instance: identity.host };
    const instance = inventory.instances.find(
      candidate => candidate.instance === identity.host,
    );
    if (instance?.error) {
      return { items: [], unavailable: [{ ...where, error: instance.error }] };
    }

    let client: Awaited<ReturnType<ProxmoxDetailsService['connect']>>['client'];
    try {
      ({ client } = await this.options.details.connect(identity.host));
    } catch (error) {
      return { items: [], unavailable: [{ ...where, error: errorOf(error) }] };
    }

    const online = new Set(
      inventory.nodes
        .filter(
          node => node.instance === identity.host && node.status === 'online',
        )
        .map(node => node.node),
    );
    const items: ProxmoxOsTemplate[] = [];
    const unavailable: ProxmoxUnavailable[] = [];
    await Promise.all(
      inventory.storages
        .filter(
          storage =>
            storage.instance === identity.host &&
            storage.content.includes(TEMPLATE_CONTENT),
        )
        .map(async ({ storage, nodes }) => {
          // The same node every time, whatever the order Proxmox lists them in.
          const node = [...nodes].sort().find(name => online.has(name));
          try {
            if (!node) {
              throw new Error(
                `None of the nodes that have the storage is online: ${nodes.join(
                  ', ',
                )}`,
              );
            }
            const entries =
              (await client.get<Array<{ volid?: string; size?: number }>>(
                `/nodes/${encodeURIComponent(
                  node,
                )}/storage/${encodeURIComponent(storage)}/content`,
                { content: TEMPLATE_CONTENT },
              )) ?? [];
            for (const { volid, size } of entries) {
              if (!volid) {
                continue;
              }
              items.push({
                ...where,
                storage,
                nodes: [...nodes].sort(),
                volid,
                name: volid.slice(volid.lastIndexOf('/') + 1),
                ...(typeof size === 'number' ? { size } : {}),
              });
            }
          } catch (error) {
            this.options.logger.debug(
              `Could not read the container templates on the storage "${storage}" of Proxmox instance "${identity.host}": ${error}`,
            );
            unavailable.push({ ...where, storage, error: errorOf(error) });
          }
        }),
    );
    return {
      items,
      unavailable: unavailable.sort(byText(entry => entry.storage ?? '')),
    };
  }
}
