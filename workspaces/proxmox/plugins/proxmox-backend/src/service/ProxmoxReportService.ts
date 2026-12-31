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
  PROXMOX_REPORT_FINDING_KINDS,
  ProxmoxInventory,
  ProxmoxInventoryGuest,
  ProxmoxReport,
  ProxmoxReportFinding,
} from '@backstage-community/plugin-proxmox-common';
import { findMissingTargets, ProxmoxInstanceIdentity } from './entityLinks';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';
import { ProxmoxInventoryService } from './ProxmoxInventoryService';
import {
  ProxmoxRrdRow,
  rrdQuery,
  toUsagePoints,
} from './ProxmoxUsageHistoryService';

const GIB = 1024 ** 3;
const WEEK_SECONDS = 7 * 24 * 60 * 60;

/** When a guest counts as oversized: weekly averages below these shares. */
export const OVERSIZED_THRESHOLDS = {
  /** Share of the CPUs; checked with this many CPUs or more. */
  cpu: 0.1,
  minCpus: 2,
  /** Share of the memory; checked with this much memory or more. */
  memory: 0.3,
  minMemory: 2 * GIB,
};

/**
 * A backup older than this is stale: a week and a day, so that a weekly
 * job is not reported while it runs.
 */
export const STALE_BACKUP_SECONDS = 8 * 24 * 60 * 60;

/** Backup storages are read this many at a time. */
const STORAGE_CONCURRENCY = 6;

type BackupStorage = {
  storage?: string;
  shared?: number;
  enabled?: number;
  active?: number;
};

type BackupEntry = {
  vmid?: number | string;
  ctime?: number;
  /** Set by a Proxmox Backup Server. */
  verification?: { state?: string };
};

function age(seconds: number): string {
  const days = Math.floor(seconds / (24 * 60 * 60));
  return days === 1 ? '1 day' : `${days} days`;
}

/** Usage histories are read this many at a time. */
const HISTORY_CONCURRENCY = 6;
/** Fewer recorded points than this say nothing about a week. */
const MIN_POINTS = 10;

const percent = (share: number) => `${Math.round(share * 100)} %`;
const gib = (bytes: number) =>
  `${Number((bytes / GIB).toFixed(bytes < 10 * GIB ? 1 : 0))} GiB`;
const label = (guest: ProxmoxInventoryGuest) =>
  guest.type === 'container' ? 'container' : 'virtual machine';

function average(values: Array<number | undefined>): number | undefined {
  const known = values.filter(
    (value): value is number => typeof value === 'number',
  );
  return known.length >= MIN_POINTS
    ? known.reduce((sum, value) => sum + value, 0) / known.length
    : undefined;
}

/**
 * Points out where the Proxmox instances and the catalog have drifted
 * apart, and which guests hold resources they do not use. Only issues read
 * requests and keeps nothing.
 */
export class ProxmoxReportService {
  constructor(
    private readonly options: {
      inventory: ProxmoxInventoryService;
      details: ProxmoxDetailsService;
      instances: ProxmoxInstanceIdentity[];
      logger: LoggerService;
      now?: () => Date;
    },
  ) {}

  /**
   * Makes the report. With a `filter`, the caller sees a part of the
   * inventory only, and the report is about that part.
   */
  async getReport(
    credentials: BackstageCredentials,
    options?: { filter?: (inventory: ProxmoxInventory) => ProxmoxInventory },
  ): Promise<ProxmoxReport> {
    const { inventory: everything, entities } =
      await this.options.inventory.getInventoryWithEntities(credentials);
    const inventory = options?.filter?.(everything) ?? everything;
    const limited = Boolean(inventory.limited);
    const guests = inventory.guests.filter(guest => !guest.template);
    const findings: ProxmoxReportFinding[] = [];
    const warnings: string[] = [];

    for (const instance of inventory.instances) {
      if (instance.error) {
        warnings.push(
          `Proxmox instance "${instance.connectionTitle}" could not be read and is not part of the report: ${instance.error.message}`,
        );
      }
    }

    const about = (guest: ProxmoxInventoryGuest) => ({
      connectionTitle: guest.connectionTitle,
      instance: guest.instance,
      guest: {
        type: guest.type,
        vmid: guest.vmid,
        ...(guest.name ? { name: guest.name } : {}),
        node: guest.node,
        status: guest.status,
        ...(guest.pool ? { pool: guest.pool } : {}),
        tags: guest.tags,
      },
    });

    if (everything.catalogError) {
      warnings.push(
        `Guests without a catalog entity and entities that point at nothing are not reported. ${everything.catalogError}`,
      );
    } else {
      for (const guest of guests) {
        if (guest.entityRefs.length === 0) {
          findings.push({
            kind: 'no-entity',
            message: `No catalog entity refers to this ${label(guest)}.`,
            ...about(guest),
          });
        }
      }

      // Judged by everything that exists, so that a guest the caller may
      // not see is not called missing; shown for the instances they may see.
      const readHosts = everything.instances
        .filter(instance => !instance.error)
        .map(instance => instance.instance);
      const visibleHosts = inventory.instances.map(i => i.instance);
      for (const target of findMissingTargets(
        entities,
        this.options.instances,
        {
          hosts: readHosts,
          nodes: everything.nodes,
          guests: everything.guests,
        },
      )) {
        if (target.host ? !visibleHosts.includes(target.host) : limited) {
          continue;
        }
        const title = this.options.instances.find(
          instance => instance.host === target.host,
        )?.title;
        findings.push({
          kind: 'missing-target',
          message: `The entity ${target.problem}.`,
          entityRef: target.entityRef,
          ...(target.host
            ? { instance: target.host, connectionTitle: title ?? target.host }
            : {}),
        });
      }
    }

    for (const guest of guests) {
      if (guest.status === 'stopped' && guest.diskSize) {
        findings.push({
          kind: 'stopped-with-disk',
          message: `This ${label(guest)} is stopped and has ${gib(
            guest.diskSize,
          )} of disk space allocated.`,
          ...about(guest),
          diskSize: guest.diskSize,
        });
      }
      if (guest.backupJob === false) {
        findings.push({
          kind: 'no-backup-job',
          message: `No backup job covers this ${label(guest)}.`,
          ...about(guest),
        });
      }
    }
    for (const instance of inventory.instances) {
      const own = guests.filter(guest => guest.instance === instance.instance);
      if (
        !instance.error &&
        own.length > 0 &&
        own.every(guest => guest.backupJob === undefined)
      ) {
        warnings.push(
          `Proxmox instance "${instance.connectionTitle}" did not say which guests a backup job covers, so none is reported as without one.`,
        );
      }
    }

    const now = Math.floor(
      (this.options.now?.() ?? new Date()).getTime() / 1000,
    );
    for (const instance of inventory.instances) {
      const own = guests.filter(guest => guest.instance === instance.instance);
      if (instance.error || own.length === 0) {
        continue;
      }
      const backups = await this.lastBackups(
        instance.instance,
        everything.nodes
          .filter(
            node =>
              // A token that may not audit the node sees no status; the
              // node answers all the same.
              node.instance === instance.instance && node.status !== 'offline',
          )
          .map(node => node.node),
      );
      if (backups.asked === 0) {
        warnings.push(
          `No node of Proxmox instance "${instance.connectionTitle}" could be asked for its backup storages, so none of its guests is reported as without a recent backup.`,
        );
        continue;
      }
      if (backups.unread.length > 0) {
        warnings.push(
          `The backup storage${
            backups.unread.length > 1 ? 's' : ''
          } ${backups.unread
            .map(name => `"${name}"`)
            .join(', ')} of Proxmox instance "${
            instance.connectionTitle
          }" could not be read, so none of its guests is reported as without a recent backup.`,
        );
        continue;
      }
      for (const guest of own) {
        const lastBackup = backups.newest.get(guest.vmid);
        if (lastBackup === undefined) {
          findings.push({
            kind: 'stale-backup',
            message: `This ${label(guest)} has no backup.`,
            ...about(guest),
          });
        } else if (now - lastBackup > STALE_BACKUP_SECONDS) {
          findings.push({
            kind: 'stale-backup',
            message: `The last backup of this ${label(guest)} is ${age(
              now - lastBackup,
            )} old.`,
            ...about(guest),
            lastBackup,
          });
        }
      }
    }

    const { oversized, unread } = await this.oversized(guests);
    findings.push(
      ...oversized.map(({ guest, ...figures }) => ({
        kind: 'oversized' as const,
        ...about(guest),
        ...figures,
      })),
    );
    if (unread > 0) {
      warnings.push(
        `The usage history of ${unread} guest${
          unread > 1 ? 's' : ''
        } could not be read; ${
          unread > 1 ? 'they were' : 'it was'
        } not checked for size.`,
      );
    }

    const order = (finding: ProxmoxReportFinding) =>
      PROXMOX_REPORT_FINDING_KINDS.indexOf(finding.kind);
    return {
      generatedAt: (this.options.now?.() ?? new Date()).toISOString(),
      findings: findings.sort(
        (a, b) =>
          order(a) - order(b) ||
          (a.instance ?? '').localeCompare(b.instance ?? '') ||
          (a.guest?.vmid ?? 0) - (b.guest?.vmid ?? 0) ||
          (a.entityRef ?? '').localeCompare(b.entityRef ?? ''),
      ),
      warnings,
      ...(limited ? { limited: true } : {}),
    };
  }

  /**
   * When the newest good backup of each guest of an instance was made, by
   * guest id, from every backup storage the given nodes can see. A shared
   * storage is read once. `unread` names what could not be read: without
   * it, nothing can be said about any guest.
   */
  private async lastBackups(
    instance: string,
    nodes: string[],
  ): Promise<{
    newest: Map<number, number>;
    unread: string[];
    asked: number;
  }> {
    const newest = new Map<number, number>();
    const unread: string[] = [];
    const debug = (what: string, error: unknown) =>
      this.options.logger.debug(
        `Could not read ${what} of Proxmox instance "${instance}": ${error}`,
      );

    let client: Awaited<ReturnType<ProxmoxDetailsService['connect']>>['client'];
    try {
      ({ client } = await this.options.details.connect(instance));
    } catch (error) {
      debug('the backups', error);
      return { newest, unread: ['*'], asked: nodes.length };
    }

    // What to read: every local storage on its node, a shared one once.
    const reads = new Map<string, { node: string; storage: string }>();
    await Promise.all(
      nodes.map(async node => {
        try {
          const storages =
            (await client.get<BackupStorage[]>(
              `/nodes/${encodeURIComponent(node)}/storage`,
              { content: 'backup' },
            )) ?? [];
          for (const { storage, shared, enabled, active } of storages) {
            // Nothing can be read from a storage that is switched off.
            if (!storage || enabled === 0 || active === 0) {
              continue;
            }
            const key = shared ? storage : `${node}/${storage}`;
            const known = reads.get(key);
            // The same node every time, whatever answers first.
            if (!known || node.localeCompare(known.node) < 0) {
              reads.set(key, { node, storage });
            }
          }
        } catch (error) {
          debug(`the backup storages of node "${node}"`, error);
          unread.push(`${node}/*`);
        }
      }),
    );

    const queue = [...reads.values()];
    const worker = async () => {
      for (let read = queue.shift(); read; read = queue.shift()) {
        try {
          const entries =
            (await client.get<BackupEntry[]>(
              `/nodes/${encodeURIComponent(
                read.node,
              )}/storage/${encodeURIComponent(read.storage)}/content`,
              { content: 'backup' },
            )) ?? [];
          for (const entry of entries) {
            const vmid = Number(entry.vmid);
            if (
              !Number.isInteger(vmid) ||
              typeof entry.ctime !== 'number' ||
              entry.verification?.state === 'failed'
            ) {
              continue;
            }
            newest.set(vmid, Math.max(newest.get(vmid) ?? 0, entry.ctime));
          }
        } catch (error) {
          debug(`the backup storage "${read.storage}"`, error);
          unread.push(read.storage);
        }
      }
    };
    await Promise.all(
      Array.from(
        { length: Math.min(STORAGE_CONCURRENCY, queue.length) },
        worker,
      ),
    );
    return {
      newest,
      unread: [...new Set(unread)].sort(),
      asked: nodes.length,
    };
  }

  /**
   * The guests that ran all week and used little of their CPUs or memory.
   * Only those are asked for their history; one that cannot be read is
   * counted and must not fail the report.
   */
  private async oversized(guests: ProxmoxInventoryGuest[]): Promise<{
    oversized: Array<
      Pick<
        ProxmoxReportFinding,
        'message' | 'oversized' | 'cpus' | 'cpu' | 'memory'
      > & { guest: ProxmoxInventoryGuest }
    >;
    unread: number;
  }> {
    const limits = OVERSIZED_THRESHOLDS;
    const candidates = guests.filter(
      guest =>
        guest.status === 'running' &&
        (guest.uptime ?? 0) >= WEEK_SECONDS &&
        ((guest.cpus ?? 0) >= limits.minCpus ||
          (guest.memory?.total ?? 0) >= limits.minMemory),
    );
    const oversized: Awaited<
      ReturnType<ProxmoxReportService['oversized']>
    >['oversized'] = [];
    let unread = 0;

    const check = async (guest: ProxmoxInventoryGuest) => {
      const { client } = await this.options.details.connect(guest.instance);
      const rows = await client.get<ProxmoxRrdRow[]>(
        `/nodes/${encodeURIComponent(guest.node)}/${
          guest.type === 'container' ? 'lxc' : 'qemu'
        }/${guest.vmid}/rrddata`,
        rrdQuery('week'),
      );
      const points = toUsagePoints(rows, 'guest');
      const cpus = guest.cpus ?? 0;
      const memoryTotal = guest.memory?.total ?? 0;
      const cpu = average(points.map(point => point.cpu));
      const memoryUsed = average(points.map(point => point.memoryUsed));

      const reasons: Array<'cpu' | 'memory'> = [];
      const said: string[] = [];
      if (cpu !== undefined && cpus >= limits.minCpus && cpu < limits.cpu) {
        reasons.push('cpu');
        said.push(`${percent(cpu)} of its ${cpus} CPUs`);
      }
      if (
        memoryUsed !== undefined &&
        memoryTotal >= limits.minMemory &&
        memoryUsed / memoryTotal < limits.memory
      ) {
        reasons.push('memory');
        said.push(
          `${percent(memoryUsed / memoryTotal)} of its ${gib(
            memoryTotal,
          )} of memory`,
        );
      }
      if (reasons.length === 0) {
        return;
      }
      oversized.push({
        guest,
        message: `This ${label(guest)} used on average ${said.join(
          ' and ',
        )} over the last week.`,
        oversized: reasons,
        ...(cpus ? { cpus } : {}),
        ...(cpu !== undefined ? { cpu } : {}),
        ...(memoryUsed !== undefined && memoryTotal
          ? { memory: { used: Math.round(memoryUsed), total: memoryTotal } }
          : {}),
      });
    };

    const queue = [...candidates];
    const worker = async () => {
      for (let guest = queue.shift(); guest; guest = queue.shift()) {
        try {
          await check(guest);
        } catch (error) {
          unread += 1;
          this.options.logger.debug(
            `Could not read the usage history of Proxmox guest ${guest.vmid} on "${guest.connectionTitle}": ${error}`,
          );
        }
      }
    };
    await Promise.all(
      Array.from(
        { length: Math.min(HISTORY_CONCURRENCY, queue.length) },
        worker,
      ),
    );
    return { oversized, unread };
  }
}
