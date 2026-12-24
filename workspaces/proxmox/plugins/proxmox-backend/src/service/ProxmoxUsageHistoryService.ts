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

import { NotFoundError } from '@backstage/errors';
import {
  ProxmoxGuestGroupSelector,
  ProxmoxUsageHistory,
  ProxmoxUsagePoint,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import {
  ConnectedProxmox,
  isGuest,
  ProxmoxDetailsService,
  ProxmoxResource,
} from './ProxmoxDetailsService';
import { ProxmoxTarget } from './resolveTarget';

/** A row of the usage history Proxmox records (its RRD data). */
export type ProxmoxRrdRow = Record<string, unknown>;

/** What Proxmox is asked for: the averages it recorded for a timeframe. */
export const rrdQuery = (timeframe: ProxmoxUsageTimeframe) => ({
  timeframe,
  cf: 'AVERAGE',
});

/** How the fields of a guest and of a node are called in a point. */
const GUEST_FIELDS: Array<[string, keyof ProxmoxUsagePoint]> = [
  ['cpu', 'cpu'],
  ['maxcpu', 'cpus'],
  ['mem', 'memoryUsed'],
  ['maxmem', 'memoryTotal'],
  ['disk', 'diskUsed'],
  ['maxdisk', 'diskTotal'],
  ['netin', 'netIn'],
  ['netout', 'netOut'],
  ['diskread', 'diskRead'],
  ['diskwrite', 'diskWrite'],
];
const NODE_FIELDS: Array<[string, keyof ProxmoxUsagePoint]> = [
  ['cpu', 'cpu'],
  ['maxcpu', 'cpus'],
  ['iowait', 'ioWait'],
  ['loadavg', 'loadAverage'],
  ['memused', 'memoryUsed'],
  ['memtotal', 'memoryTotal'],
  ['swapused', 'swapUsed'],
  ['swaptotal', 'swapTotal'],
  ['rootused', 'diskUsed'],
  ['roottotal', 'diskTotal'],
  ['netin', 'netIn'],
  ['netout', 'netOut'],
];

/**
 * Turns the history rows of Proxmox into points, oldest first. Figures that
 * were not recorded stay absent instead of becoming zero, and fields this
 * plugin does not know are ignored.
 */
export function toUsagePoints(
  rows: ProxmoxRrdRow[] | null | undefined,
  kind: 'guest' | 'node',
): ProxmoxUsagePoint[] {
  const fields = kind === 'guest' ? GUEST_FIELDS : NODE_FIELDS;
  const points: ProxmoxUsagePoint[] = [];

  for (const row of rows ?? []) {
    if (typeof row?.time !== 'number' || !Number.isFinite(row.time)) {
      continue;
    }
    const point: ProxmoxUsagePoint = { time: row.time };
    for (const [from, to] of fields) {
      const value = row[from];
      if (typeof value === 'number' && Number.isFinite(value)) {
        point[to] = value;
      }
    }
    // Proxmox records a disk usage of 0 for virtual machines, whose disks it
    // cannot look into.
    if (kind === 'guest' && point.diskUsed === 0) {
      delete point.diskUsed;
    }
    points.push(point);
  }

  return points.sort((a, b) => a.time - b.time);
}

const SUMMED: Array<keyof ProxmoxUsagePoint> = [
  'cpus',
  'memoryUsed',
  'memoryTotal',
  'swapUsed',
  'swapTotal',
  'diskUsed',
  'diskTotal',
  'netIn',
  'netOut',
];
const WEIGHTED_BY_CPUS: Array<keyof ProxmoxUsagePoint> = ['cpu', 'ioWait'];

/**
 * Combines the histories of the nodes of an instance point by point: sums,
 * and CPU figures weighted by the CPUs of each node. A load average of
 * several nodes means nothing and is left out.
 */
export function aggregateUsagePoints(
  histories: ProxmoxUsagePoint[][],
): ProxmoxUsagePoint[] {
  const buckets = new Map<number, ProxmoxUsagePoint[]>();
  for (const points of histories) {
    for (const point of points) {
      const minute = Math.round(point.time / 60) * 60;
      buckets.set(minute, [...(buckets.get(minute) ?? []), point]);
    }
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([time, points]) => {
      const result: ProxmoxUsagePoint = { time };
      for (const field of SUMMED) {
        const values = points.flatMap(point =>
          point[field] === undefined ? [] : [point[field]!],
        );
        if (values.length) {
          result[field] = values.reduce((sum, value) => sum + value, 0);
        }
      }
      for (const field of WEIGHTED_BY_CPUS) {
        const weighted = points.filter(
          point => point[field] !== undefined && point.cpus,
        );
        const cpus = weighted.reduce((sum, point) => sum + point.cpus!, 0);
        if (cpus > 0) {
          result[field] =
            weighted.reduce(
              (sum, point) => sum + point[field]! * point.cpus!,
              0,
            ) / cpus;
        }
      }
      return result;
    });
}

/** How many histories of the members of a group are read at once. */
const GROUP_CONCURRENCY = 8;

/**
 * Reads the usage Proxmox recorded over the last hour, or a longer
 * timeframe, for a virtual machine, a container, a node or, taken together,
 * the nodes of an instance. Only issues read requests and keeps nothing.
 */
export class ProxmoxUsageHistoryService {
  constructor(private readonly options: { details: ProxmoxDetailsService }) {}

  async getHistory(
    target: ProxmoxTarget,
    options?: { fromAnnotations?: boolean; timeframe?: ProxmoxUsageTimeframe },
  ): Promise<ProxmoxUsageHistory> {
    const connected = await this.options.details.connect(
      target.instance,
      options,
    );
    const timeframe = options?.timeframe ?? 'hour';

    switch (target.kind) {
      case 'guest':
        return this.guestHistory(connected, target.vmid, timeframe);
      case 'guests':
        return this.groupHistory(connected, target, timeframe);
      case 'node':
        return this.nodeHistory(connected, target.node, timeframe);
      default:
        return this.instanceHistory(connected, timeframe);
    }
  }

  private async guestHistory(
    { client, connection }: ConnectedProxmox,
    vmid: number,
    timeframe: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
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

    const rows = await client.get<ProxmoxRrdRow[]>(
      `/nodes/${encodeURIComponent(resource.node)}/${
        resource.type
      }/${vmid}/rrddata`,
      rrdQuery(timeframe),
    );
    return {
      type: resource.type === 'lxc' ? 'container' : 'vm',
      timeframe,
      points: toUsagePoints(rows, 'guest'),
    };
  }

  /**
   * The members of a group taken together. Their histories are read a few
   * at a time, and one that cannot be read must not hide the others.
   */
  private async groupHistory(
    connected: ConnectedProxmox,
    selector: ProxmoxGuestGroupSelector,
    timeframe: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    const { guests } = await this.options.details.groupMembers(
      connected,
      selector,
    );
    const histories: ProxmoxUsagePoint[][] = new Array(guests.length);
    let next = 0;
    const worker = async () => {
      while (next < guests.length) {
        const index = next++;
        const guest = guests[index];
        histories[index] = await connected.client
          .get<ProxmoxRrdRow[]>(
            `/nodes/${encodeURIComponent(guest.node)}/${
              guest.type === 'container' ? 'lxc' : 'qemu'
            }/${guest.vmid}/rrddata`,
            rrdQuery(timeframe),
          )
          .then(
            rows => toUsagePoints(rows, 'guest'),
            (): ProxmoxUsagePoint[] => [],
          );
      }
    };
    await Promise.all(
      Array.from(
        { length: Math.min(GROUP_CONCURRENCY, guests.length) },
        worker,
      ),
    );
    const missingGuests = guests
      .filter((_, index) => !histories[index].length)
      .map(guest => guest.vmid);

    return {
      type: 'guests',
      timeframe,
      points: aggregateUsagePoints(histories),
      ...(missingGuests.length ? { missingGuests } : {}),
    };
  }

  private async nodeNames({ client }: ConnectedProxmox): Promise<string[]> {
    const resources =
      (await client.get<ProxmoxResource[]>('/cluster/resources', {
        type: 'node',
      })) ?? [];
    return resources
      .filter(resource => resource.type === 'node' && resource.node)
      .map(resource => resource.node!)
      .sort();
  }

  private async nodePoints(
    { client }: ConnectedProxmox,
    node: string,
    timeframe: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsagePoint[]> {
    return toUsagePoints(
      await client.get<ProxmoxRrdRow[]>(
        `/nodes/${encodeURIComponent(node)}/rrddata`,
        rrdQuery(timeframe),
      ),
      'node',
    );
  }

  private async nodeHistory(
    connected: ConnectedProxmox,
    node: string,
    timeframe: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    if (!(await this.nodeNames(connected)).includes(node)) {
      throw new NotFoundError(
        `Proxmox connection "${connected.connection.title}" has no node named "${node}"`,
      );
    }
    return {
      type: 'node',
      timeframe,
      points: await this.nodePoints(connected, node, timeframe),
    };
  }

  private async instanceHistory(
    connected: ConnectedProxmox,
    timeframe: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    const nodes = await this.nodeNames(connected);
    // A node that is offline or not readable must not hide the others.
    const histories = await Promise.all(
      nodes.map(node =>
        this.nodePoints(connected, node, timeframe).catch(
          (): ProxmoxUsagePoint[] => [],
        ),
      ),
    );
    const missingNodes = nodes.filter((_, index) => !histories[index].length);

    return {
      type: 'instance',
      timeframe,
      points: aggregateUsagePoints(histories),
      ...(missingNodes.length ? { missingNodes } : {}),
    };
  }
}
