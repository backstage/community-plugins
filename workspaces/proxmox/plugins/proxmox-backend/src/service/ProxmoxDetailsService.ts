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

import { LoggerService } from '@backstage/backend-plugin-api';
import { InputError, NotFoundError } from '@backstage/errors';
import {
  PROXMOX_INSTANCE_ANNOTATION,
  ProxmoxDetailsBase,
  ProxmoxEntityDetails,
  ProxmoxGuestDetails,
  ProxmoxGuestGroupDetails,
  ProxmoxGuestGroupSelector,
  ProxmoxGuestSummary,
  ProxmoxInstanceDetails,
  ProxmoxNodeDetails,
  ProxmoxNodeSummary,
  ProxmoxUsage,
} from '@backstage-community/plugin-proxmox-common';
import {
  connectionHost,
  ProxmoxClient,
  ProxmoxConnectionsService,
  SelectedProxmoxConnection,
} from '@backstage-community/plugin-proxmox-node';
import {
  isGroupMember,
  ProxmoxGuestGroupTarget,
  ProxmoxTarget,
  resolveProxmoxTarget,
} from './resolveTarget';

/** An entry of the Proxmox `/cluster/resources` inventory. */
export type ProxmoxResource = {
  type: string;
  node?: string;
  vmid?: number;
  name?: string;
  status?: string;
  template?: number | boolean;
  tags?: string;
  pool?: string;
  cpu?: number;
  maxcpu?: number;
  mem?: number;
  maxmem?: number;
  disk?: number;
  maxdisk?: number;
  uptime?: number;
  /** Name of a storage. */
  storage?: string;
  shared?: number | boolean;
  /** The kind of a storage, for example `dir`. */
  plugintype?: string;
  /** What a storage holds, separated by commas. */
  content?: string;
};

type GuestStatus = {
  status?: string;
  name?: string;
  cpu?: number;
  cpus?: number;
  mem?: number;
  maxmem?: number;
  swap?: number;
  maxswap?: number;
  disk?: number;
  maxdisk?: number;
  netin?: number;
  netout?: number;
  diskread?: number;
  diskwrite?: number;
  uptime?: number;
  lock?: string;
  ha?: { managed?: number | boolean; state?: string };
};

/** What a node says about itself at `/nodes/<node>/status`. */
export type NodeStatus = {
  cpu?: number;
  uptime?: number;
  pveversion?: string;
  kversion?: string;
  'current-kernel'?: { release?: string };
  cpuinfo?: { cpus?: number; model?: string; sockets?: number };
  memory?: { used?: number; total?: number };
  swap?: { used?: number; total?: number };
  rootfs?: { used?: number; total?: number };
  loadavg?: Array<string | number>;
};

/** A connection together with the client that talks to it. */
export type ConnectedProxmox = {
  connection: SelectedProxmoxConnection;
  client: ProxmoxClient;
};

const GUEST_TYPES: Record<string, 'vm' | 'container'> = {
  qemu: 'vm',
  lxc: 'container',
};

export function usage(used?: number, total?: number): ProxmoxUsage | undefined {
  return typeof used === 'number' && typeof total === 'number' && total > 0
    ? { used, total }
    : undefined;
}

export function guestSummary(resource: ProxmoxResource): ProxmoxGuestSummary {
  return {
    type: GUEST_TYPES[resource.type],
    vmid: resource.vmid!,
    name: resource.name,
    node: resource.node ?? '',
    status: resource.status ?? 'unknown',
    template: Boolean(resource.template),
    tags: (resource.tags ?? '').split(/[;,\s]+/).filter(Boolean),
    cpu: resource.cpu,
    cpus: resource.maxcpu,
    memory: usage(resource.mem, resource.maxmem),
    // Proxmox reports 0 for virtual machines, whose disks it cannot look into.
    disk: resource.disk ? usage(resource.disk, resource.maxdisk) : undefined,
    ...(resource.pool ? { pool: resource.pool } : {}),
  };
}

export function isGuest(resource: ProxmoxResource): boolean {
  return resource.type in GUEST_TYPES && resource.vmid !== undefined;
}

/**
 * The members of a guest group among the guests of an instance, sorted by
 * id, and the named ids that are not among them.
 */
export function selectGuests(
  resources: ProxmoxResource[],
  selector: ProxmoxGuestGroupSelector,
): { guests: ProxmoxGuestSummary[]; missing: number[] } {
  const guests = resources
    .filter(isGuest)
    .map(guestSummary)
    .filter(guest => isGroupMember(selector, guest))
    .sort((a, b) => a.vmid - b.vmid);
  const found = new Set(guests.map(guest => guest.vmid));
  return {
    guests,
    missing: (selector.vmids ?? []).filter(vmid => !found.has(vmid)),
  };
}

/**
 * The usage of the members of a group taken together: what all of them may
 * use, and what the running ones use right now.
 */
export function groupUsage(
  guests: ProxmoxGuestSummary[],
): Pick<ProxmoxGuestGroupDetails, 'cpu' | 'cpus' | 'memory' | 'disk'> {
  const sum = (values: Array<number | undefined>) =>
    values.reduce<number>((total, value) => total + (value ?? 0), 0);
  const running = guests.filter(guest => guest.status === 'running');

  const cpus = sum(guests.map(guest => guest.cpus));
  const runningCpus = sum(running.map(guest => guest.cpus));
  const memoryTotal = sum(guests.map(guest => guest.memory?.total));
  const disks = guests.flatMap(guest => (guest.disk ? [guest.disk] : []));

  return {
    ...(runningCpus > 0
      ? {
          cpu:
            sum(running.map(guest => (guest.cpu ?? 0) * (guest.cpus ?? 0))) /
            runningCpus,
        }
      : {}),
    ...(cpus > 0 ? { cpus } : {}),
    ...(memoryTotal > 0
      ? {
          memory: {
            used: sum(running.map(guest => guest.memory?.used)),
            total: memoryTotal,
          },
        }
      : {}),
    ...(disks.length
      ? {
          disk: {
            used: sum(disks.map(disk => disk.used)),
            total: sum(disks.map(disk => disk.total)),
          },
        }
      : {}),
  };
}

/** The figures of an offline node are stale or zero, so they are left out. */
export function nodeSummary(resource: ProxmoxResource): ProxmoxNodeSummary {
  const status = resource.status ?? 'unknown';
  if (status === 'offline') {
    return { node: resource.node!, status };
  }
  return {
    node: resource.node!,
    status,
    cpu: resource.cpu,
    cpus: resource.maxcpu,
    memory: usage(resource.mem, resource.maxmem),
    disk: usage(resource.disk, resource.maxdisk),
    uptime: resource.uptime,
  };
}

/** What every response says about the connection and where to find the object. */
export function detailsBase(
  connection: SelectedProxmoxConnection,
  uiPath?: string,
): ProxmoxDetailsBase {
  const baseUrl = connection.baseUrl.replace(/\/+$/, '');
  return {
    connectionTitle: connection.title,
    instance: connectionHost(connection),
    webUrl: uiPath
      ? `${baseUrl}/#v1:0:=${encodeURIComponent(uiPath)}`
      : baseUrl,
  };
}

/**
 * The address that opens a console in the Proxmox web interface right away:
 * the graphical console of a virtual machine, the terminal of a container,
 * or the shell of a node.
 */
export function consoleUrl(
  connection: SelectedProxmoxConnection,
  target: { node: string } & (
    | { kind: 'qemu' | 'lxc'; vmid: number; name?: string }
    | { kind: 'node' }
  ),
): string {
  const params: Record<string, string> =
    target.kind === 'node'
      ? { console: 'shell', xtermjs: '1', node: target.node }
      : {
          console: target.kind === 'qemu' ? 'kvm' : 'lxc',
          [target.kind === 'qemu' ? 'novnc' : 'xtermjs']: '1',
          vmid: String(target.vmid),
          vmname: target.name ?? '',
          node: target.node,
        };
  return `${connection.baseUrl.replace(/\/+$/, '')}/?${new URLSearchParams({
    ...params,
    resize: 'off',
    cmd: '',
  })}`;
}

/**
 * Reads the live details of the Proxmox object a catalog entity refers to.
 * Only issues read requests.
 */
export class ProxmoxDetailsService {
  private readonly clients = new Map<string, ProxmoxClient>();

  constructor(
    private readonly options: {
      connections: ProxmoxConnectionsService;
      logger: LoggerService;
      /** Overridable so tests can supply a client backed by a fake fetch. */
      createClient?: (options: {
        connection: SelectedProxmoxConnection;
        logger: LoggerService;
      }) => ProxmoxClient;
    },
  ) {}

  async getDetails(
    annotations: Record<string, string> | undefined,
  ): Promise<ProxmoxEntityDetails> {
    return this.getDetailsOf(resolveProxmoxTarget(annotations), {
      fromAnnotations: true,
    });
  }

  /**
   * Reads the details of a Proxmox object that is named directly instead of
   * through the annotations of an entity.
   */
  async getDetailsOf(
    target: ProxmoxTarget,
    options?: { fromAnnotations?: boolean },
  ): Promise<ProxmoxEntityDetails> {
    const connected = await this.connect(target.instance, options);

    switch (target.kind) {
      case 'guest':
        return this.guestDetails(connected, target.vmid);
      case 'guests':
        return this.groupDetails(connected, target);
      case 'node':
        return this.nodeDetails(connected, target.node);
      default:
        return this.instanceDetails(connected);
    }
  }

  /**
   * Selects the connection for an instance, given by host or title, or the
   * only connection when none is given, and the client that talks to it.
   */
  async connect(
    instance: string | undefined,
    options?: { fromAnnotations?: boolean },
  ): Promise<ConnectedProxmox> {
    let connection: SelectedProxmoxConnection;
    try {
      connection = await this.options.connections.find({
        type: 'proxmox',
        query: instance ? { title: instance } : {},
        authMethods: ['token', 'password'],
      });
    } catch (error) {
      if (!options?.fromAnnotations) {
        throw error;
      }
      if (instance && error instanceof NotFoundError) {
        throw new NotFoundError(
          `The "${PROXMOX_INSTANCE_ANNOTATION}" annotation of the entity does not match a configured connection. ${error.message}`,
        );
      }
      if (!instance && error instanceof InputError) {
        throw new InputError(
          `${error.message}. Set the "${PROXMOX_INSTANCE_ANNOTATION}" annotation of the entity to the host or title of one of them.`,
        );
      }
      throw error;
    }

    // One client per connection, so that password tickets are reused.
    let client = this.clients.get(connection.baseUrl);
    if (!client) {
      const { logger, createClient } = this.options;
      client = createClient
        ? createClient({ connection, logger })
        : ProxmoxClient.create({ connection, logger });
      this.clients.set(connection.baseUrl, client);
    }
    return { connection, client };
  }

  private base(
    { connection }: ConnectedProxmox,
    uiPath?: string,
  ): ProxmoxDetailsBase {
    return detailsBase(connection, uiPath);
  }

  private async guestDetails(
    connected: ConnectedProxmox,
    vmid: number,
  ): Promise<ProxmoxGuestDetails> {
    const { client, connection } = connected;
    // The inventory says whether the id is a VM or a container, and on which
    // node it runs right now.
    const resources =
      (await client.get<ProxmoxResource[]>('/cluster/resources', {
        type: 'vm',
      })) ?? [];
    const resource = resources.find(r => isGuest(r) && r.vmid === vmid);
    if (!resource || !resource.node) {
      throw new NotFoundError(
        `Proxmox connection "${connection.title}" has no virtual machine or container with the id ${vmid}`,
      );
    }

    const path = `/nodes/${encodeURIComponent(resource.node)}/${
      resource.type
    }/${vmid}`;
    const [status, config] = await Promise.all([
      client.get<GuestStatus>(`${path}/status/current`),
      client.get<Record<string, unknown>>(`${path}/config`),
    ]);
    const summary = guestSummary(resource);

    return {
      ...this.base(connected, `${resource.type}/${vmid}`),
      ...summary,
      name: status?.name ?? summary.name,
      status: status?.status ?? summary.status,
      cpu: status?.cpu,
      cpus: status?.cpus,
      memory: usage(status?.mem, status?.maxmem),
      swap: usage(status?.swap, status?.maxswap),
      disk: usage(status?.disk, status?.maxdisk),
      netIn: status?.netin,
      netOut: status?.netout,
      diskRead: status?.diskread,
      diskWrite: status?.diskwrite,
      uptime: status?.uptime,
      lock: status?.lock,
      haState: status?.ha?.managed ? status.ha.state : undefined,
      ...((status?.status ?? summary.status) === 'running' && !summary.template
        ? {
            consoleUrl: consoleUrl(connection, {
              kind: resource.type as 'qemu' | 'lxc',
              vmid,
              name: status?.name ?? summary.name,
              node: resource.node,
            }),
          }
        : {}),
      config: Object.fromEntries(
        Object.entries(config ?? {}).filter(
          (entry): entry is [string, string | number] =>
            typeof entry[1] === 'string' || typeof entry[1] === 'number',
        ),
      ),
    };
  }

  /** The guests of the instance that belong to a group. */
  async groupMembers(
    { client }: ConnectedProxmox,
    selector: ProxmoxGuestGroupSelector,
  ): Promise<{ guests: ProxmoxGuestSummary[]; missing: number[] }> {
    const resources =
      (await client.get<ProxmoxResource[]>('/cluster/resources', {
        type: 'vm',
      })) ?? [];
    return selectGuests(resources, selector);
  }

  private async groupDetails(
    connected: ConnectedProxmox,
    target: ProxmoxGuestGroupTarget,
  ): Promise<ProxmoxGuestGroupDetails> {
    const { vmids, tags, pool } = target;
    const selector = {
      ...(vmids ? { vmids } : {}),
      ...(tags ? { tags } : {}),
      ...(pool ? { pool } : {}),
    };
    const { guests, missing } = await this.groupMembers(connected, selector);

    return {
      ...this.base(connected),
      type: 'guests',
      selector,
      guests,
      runningCount: guests.filter(guest => guest.status === 'running').length,
      ...groupUsage(guests),
      missing,
    };
  }

  private async nodeDetails(
    connected: ConnectedProxmox,
    node: string,
  ): Promise<ProxmoxNodeDetails> {
    const { client, connection } = connected;
    const resources =
      (await client.get<ProxmoxResource[]>('/cluster/resources')) ?? [];
    const resource = resources.find(r => r.type === 'node' && r.node === node);
    if (!resource) {
      throw new NotFoundError(
        `Proxmox connection "${connection.title}" has no node named "${node}"`,
      );
    }

    const summary = nodeSummary(resource);
    const reading =
      summary.status === 'offline'
        ? undefined
        : client.get<NodeStatus>(`/nodes/${encodeURIComponent(node)}/status`);
    // A node the cluster knows nothing about may not answer either; that
    // is then all there is to say. One that answers is online.
    const status =
      summary.status === 'unknown'
        ? await reading?.catch(() => undefined)
        : await reading;
    if (summary.status === 'unknown' && status) {
      summary.status = 'online';
    }

    return {
      ...this.base(connected, `node/${node}`),
      ...summary,
      type: 'node',
      cpu: status?.cpu ?? summary.cpu,
      cpus: status?.cpuinfo?.cpus ?? summary.cpus,
      memory:
        usage(status?.memory?.used, status?.memory?.total) ?? summary.memory,
      uptime: status?.uptime ?? summary.uptime,
      pveVersion: status?.pveversion,
      kernelVersion: status?.['current-kernel']?.release ?? status?.kversion,
      cpuModel: status?.cpuinfo?.model,
      cpuSockets: status?.cpuinfo?.sockets,
      swap: usage(status?.swap?.used, status?.swap?.total),
      rootFs: usage(status?.rootfs?.used, status?.rootfs?.total),
      loadAverage: status?.loadavg?.map(Number),
      ...(summary.status === 'offline'
        ? {}
        : { consoleUrl: consoleUrl(connection, { kind: 'node', node }) }),
      guests: resources
        .filter(r => isGuest(r) && r.node === node)
        .map(guestSummary)
        .sort((a, b) => a.vmid - b.vmid),
    };
  }

  private async instanceDetails(
    connected: ConnectedProxmox,
  ): Promise<ProxmoxInstanceDetails> {
    const { client } = connected;
    const [version, clusterStatus, resources] = await Promise.all([
      client.get<{ version?: string }>('/version'),
      // Needs Sys.Audit; the cluster name is not worth failing the request.
      client
        .get<Array<{ type?: string; name?: string }>>('/cluster/status')
        .catch(() => undefined),
      client.get<ProxmoxResource[]>('/cluster/resources'),
    ]);
    const guests = (resources ?? []).filter(isGuest);

    return {
      ...this.base(connected),
      type: 'instance',
      version: version?.version,
      clusterName: clusterStatus?.find(entry => entry.type === 'cluster')?.name,
      nodes: (resources ?? [])
        .filter(r => r.type === 'node' && r.node)
        .map(nodeSummary)
        .sort((a, b) => a.node.localeCompare(b.node)),
      vmCount: guests.filter(r => r.type === 'qemu').length,
      containerCount: guests.filter(r => r.type === 'lxc').length,
    };
  }
}
