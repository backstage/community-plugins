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
