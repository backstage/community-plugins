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
  ProxmoxCephCheck,
  ProxmoxHaService,
  ProxmoxHealthLevel,
  ProxmoxInstanceHealth,
  ProxmoxInstanceHealthNode,
  ProxmoxInstanceHealthWarning,
} from '@backstage-community/plugin-proxmox-common';
import {
  ProxmoxDetailsService,
  ProxmoxResource,
} from './ProxmoxDetailsService';

type ClusterStatusEntry = {
  type?: string;
  name?: string;
  quorate?: number | boolean;
};

type HaStatusEntry = {
  id?: string;
  type?: string;
  node?: string;
  sid?: string;
  state?: string;
  quorate?: number | string | boolean;
};

type CephStatus = {
  health?: {
    status?: string;
    checks?: Record<
      string,
      { severity?: string; summary?: { message?: string } } | undefined
    >;
  };
};

/** How many nodes are asked for their pending updates at once. */
const UPDATES_CONCURRENCY = 8;

/** What Proxmox itself said about a failed request, without the wrapping. */
function reason(error: unknown): string {
  return String((error as Error | undefined)?.message ?? error)
    .split(/\(HTTP \d+\): /)
    .pop()!
    .trim();
}

const isNotAllowed = (error: unknown) =>
  (error as Error | undefined)?.name === 'NotAllowedError';

/** Proxmox answers with an error, not with "no", when there is no Ceph. */
function isCephAbsent(error: unknown): boolean {
  return (
    (error as Error | undefined)?.name === 'NotFoundError' ||
    /not installed|not initialized|no such file/i.test(reason(error))
  );
}

const truthy = (value: unknown) => value === true || Number(value) === 1;

const CEPH_ORDER = ['HEALTH_ERR', 'HEALTH_WARN'];

/** The Ceph part of the health, from what `ceph status` says. */
export function toCephHealth(
  status: CephStatus | null | undefined,
): ProxmoxInstanceHealth['ceph'] {
  const checks: ProxmoxCephCheck[] = Object.entries(
    status?.health?.checks ?? {},
  )
    .map(([name, check]) => ({
      name,
      severity: check?.severity ?? 'HEALTH_WARN',
      ...(check?.summary?.message ? { summary: check.summary.message } : {}),
    }))
    .sort(
      (a, b) =>
        (CEPH_ORDER.indexOf(a.severity) + 1 || 9) -
          (CEPH_ORDER.indexOf(b.severity) + 1 || 9) ||
        a.name.localeCompare(b.name),
    );
  return { status: status?.health?.status ?? 'unknown', checks };
}

/** How the parts add up. Pending updates and unread parts do not count. */
export function healthLevel(
  health: Omit<ProxmoxInstanceHealth, 'level' | 'warnings'>,
): ProxmoxHealthLevel {
  const states = health.ha?.services.map(service => service.state) ?? [];
  if (
    health.cluster?.quorate === false ||
    health.ceph?.status === 'HEALTH_ERR' ||
    states.some(state => state === 'error' || state === 'fence')
  ) {
    return 'critical';
  }
  if (
    health.nodes.some(node => node.status !== 'online') ||
    (health.ceph && health.ceph.status !== 'HEALTH_OK') ||
    states.includes('recovery')
  ) {
    return 'warning';
  }
  return 'ok';
}

/**
 * Reads the health of an instance: quorum and nodes, high availability,
 * Ceph and pending updates. Each part is read on its own; one that cannot be
 * read is named in the answer and does not fail the others. Only reads.
 */
export class ProxmoxHealthService {
  constructor(private readonly options: { details: ProxmoxDetailsService }) {}

  async getHealth(
    instance: string | undefined,
    options?: { fromAnnotations?: boolean },
  ): Promise<ProxmoxInstanceHealth> {
    const { client } = await this.options.details.connect(instance, options);
    const warnings: ProxmoxInstanceHealthWarning[] = [];

    const [resources, clusterStatus, haStatus, cephStatus] = await Promise.all([
      // Without the nodes there is nothing to say; this one may fail.
      client.get<ProxmoxResource[]>('/cluster/resources', { type: 'node' }),
      client.get<ClusterStatusEntry[]>('/cluster/status').catch(error => {
        warnings.push({
          part: 'quorum',
          message: `The cluster status could not be read: ${reason(error)}`,
        });
        return undefined;
      }),
      client.get<HaStatusEntry[]>('/cluster/ha/status/current').catch(error => {
        warnings.push({
          part: 'ha',
          message: `The state of high availability could not be read: ${reason(
            error,
          )}`,
        });
        return undefined;
      }),
      client.get<CephStatus>('/cluster/ceph/status').then(
        status => ({ status }),
        error => {
          if (!isCephAbsent(error)) {
            warnings.push({
              part: 'ceph',
              message: `The health of Ceph could not be read: ${reason(error)}`,
            });
          }
          return undefined;
        },
      ),
    ]);

    const nodes: ProxmoxInstanceHealthNode[] = (resources ?? [])
      .filter(resource => resource.type === 'node' && resource.node)
      .map(resource => ({
        node: resource.node!,
        status: resource.status ?? 'unknown',
      }))
      .sort((a, b) => a.node.localeCompare(b.node));
    await this.askSilentNodes(client, nodes);
    await this.readUpdates(client, nodes, warnings);

    const haEntries = Array.isArray(haStatus) ? haStatus : undefined;
    const ha = haEntries && {
      ...(haEntries.find(entry => entry.type === 'master')?.node
        ? { manager: haEntries.find(entry => entry.type === 'master')!.node }
        : {}),
      services: haEntries
        .filter(entry => entry.type === 'service')
        .map(
          (entry): ProxmoxHaService => ({
            id: entry.sid ?? String(entry.id ?? '').replace(/^service:/, ''),
            state: entry.state ?? 'unknown',
            ...(entry.node ? { node: entry.node } : {}),
          }),
        )
        .sort((a, b) => a.id.localeCompare(b.id)),
    };

    const health = {
      ...this.cluster(clusterStatus, haEntries, nodes.length),
      nodes,
      ...(ha ? { ha } : {}),
      ...(cephStatus ? { ceph: toCephHealth(cephStatus.status) } : {}),
    };
    const order = ['quorum', 'ha', 'ceph', 'updates'];
    return {
      level: healthLevel(health),
      ...health,
      warnings: warnings.sort(
        (a, b) => order.indexOf(a.part) - order.indexOf(b.part),
      ),
    };
  }

  /**
   * Whether the instance is a cluster and has quorum. The cluster status
   * says both; when it cannot be read, the HA status still knows the quorum.
   */
  private cluster(
    status: ClusterStatusEntry[] | undefined,
    ha: HaStatusEntry[] | undefined,
    nodeCount: number,
  ): Pick<ProxmoxInstanceHealth, 'cluster'> {
    if (Array.isArray(status)) {
      const entry = status.find(item => item.type === 'cluster');
      return entry
        ? {
            cluster: {
              ...(entry.name ? { name: entry.name } : {}),
              quorate: truthy(entry.quorate),
            },
          }
        : {};
    }
    const quorum = ha?.find(entry => entry.type === 'quorum');
    const quorate = quorum ? truthy(quorum.quorate) : undefined;
    // One node that has quorum is, as far as can be told, on its own.
    if (nodeCount < 2 && quorate !== false) {
      return {};
    }
    return { cluster: quorate === undefined ? {} : { quorate } };
  }

  /**
   * A node whose state the cluster does not know is asked itself: one that
   * answers is online. Six nodes at a time.
   */
  private async askSilentNodes(
    client: { get<T>(path: string): Promise<T> },
    nodes: ProxmoxInstanceHealthNode[],
  ): Promise<void> {
    const silent = nodes.filter(node => node.status === 'unknown');
    for (let at = 0; at < silent.length; at += 6) {
      await Promise.all(
        silent.slice(at, at + 6).map(async node => {
          const answer = await client
            .get<unknown>(`/nodes/${encodeURIComponent(node.node)}/status`)
            .catch(() => undefined);
          if (answer) {
            node.status = 'online';
          }
        }),
      );
    }
  }

  /**
   * Counts the pending updates of the nodes that can be asked: all but those
   * that are known to be offline.
   */
  private async readUpdates(
    client: { get<T>(path: string): Promise<T> },
    nodes: ProxmoxInstanceHealthNode[],
    warnings: ProxmoxInstanceHealthWarning[],
  ): Promise<void> {
    const online = nodes.filter(node => node.status !== 'offline');
    let notAllowed = false;
    let next = 0;
    const worker = async () => {
      while (next < online.length) {
        const node = online[next++];
        try {
          const updates = await client.get<unknown[]>(
            `/nodes/${encodeURIComponent(node.node)}/apt/update`,
          );
          node.pendingUpdates = Array.isArray(updates) ? updates.length : 0;
        } catch (error) {
          if (isNotAllowed(error)) {
            notAllowed = true;
          } else {
            warnings.push({
              part: 'updates',
              message: `The pending updates of the node ${
                node.node
              } could not be read: ${reason(error)}`,
            });
          }
        }
      }
    };
    await Promise.all(
      Array.from(
        { length: Math.min(UPDATES_CONCURRENCY, online.length) },
        worker,
      ),
    );
    if (notAllowed) {
      // One note for the instance, not one per node.
      warnings.unshift({
        part: 'updates',
        message:
          'The pending updates are not known: Proxmox lists them only to a connection with the privilege Sys.Modify on the nodes',
      });
    }
  }
}
