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
  ProxmoxCapacity,
  ProxmoxMaintenance,
  ProxmoxReport,
  ProxmoxReportFindingKind,
} from '@backstage-community/plugin-proxmox-common';
import { DANGER_LEVEL } from '../usage/UsageBar';

/** A storage that is full within this many days is running full. */
export const FULL_WITHIN_DAYS = 30;

/** The findings of the report: how many, and of which kinds, most first. */
export function countFindings(report: ProxmoxReport): {
  total: number;
  kinds: Array<{ kind: ProxmoxReportFindingKind; count: number }>;
} {
  const counts = new Map<ProxmoxReportFindingKind, number>();
  for (const finding of report.findings) {
    counts.set(finding.kind, (counts.get(finding.kind) ?? 0) + 1);
  }
  return {
    total: report.findings.length,
    kinds: [...counts]
      .map(([kind, count]) => ({ kind, count }))
      .sort((a, b) => b.count - a.count || a.kind.localeCompare(b.kind)),
  };
}

/** The nodes that wait for a reboot, and those with updates pending. */
export function countMaintenance(maintenance: ProxmoxMaintenance): {
  /** Nodes with either. */
  total: number;
  reboot: number;
  updates: number;
} {
  return {
    total: maintenance.nodes.filter(
      node => node.newerKernel || (node.pendingUpdates ?? 0) > 0,
    ).length,
    reboot: maintenance.nodes.filter(node => node.newerKernel).length,
    updates: maintenance.nodes.filter(node => (node.pendingUpdates ?? 0) > 0)
      .length,
  };
}

/**
 * The storages that are nearly full, or will be full soon at the rate they
 * grow. `now` is in milliseconds.
 */
export function countFullStorages(
  capacity: ProxmoxCapacity,
  now: number,
): { full: number; soon: number } {
  const horizon = now / 1000 + FULL_WITHIN_DAYS * 24 * 60 * 60;
  let full = 0;
  let soon = 0;
  for (const storage of capacity.storages) {
    const { used, total } = storage.usage;
    if (total > 0 && used / total >= DANGER_LEVEL) {
      full += 1;
    } else if (storage.fullAt !== undefined && storage.fullAt <= horizon) {
      soon += 1;
    }
  }
  return { full, soon };
}
