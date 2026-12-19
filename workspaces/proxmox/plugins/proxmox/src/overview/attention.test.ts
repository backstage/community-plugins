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
} from '@backstage-community/plugin-proxmox-common';
import {
  countFindings,
  countFullStorages,
  countMaintenance,
} from './attention';

const DAY = 24 * 60 * 60;
const NOW = Date.parse('2026-12-19T10:00:00Z');

describe('what needs attention', () => {
  it('counts the findings by kind, the most frequent first', () => {
    const finding = (kind: string) => ({ kind, message: 'x' });
    const report = {
      generatedAt: '',
      warnings: [],
      findings: [
        finding('oversized'),
        finding('no-backup-job'),
        finding('stale-backup'),
        finding('no-backup-job'),
        finding('stale-backup'),
        finding('no-backup-job'),
      ],
    } as unknown as ProxmoxReport;

    expect(countFindings(report)).toEqual({
      total: 6,
      kinds: [
        { kind: 'no-backup-job', count: 3 },
        { kind: 'stale-backup', count: 2 },
        { kind: 'oversized', count: 1 },
      ],
    });
    expect(countFindings({ ...report, findings: [] })).toEqual({
      total: 0,
      kinds: [],
    });
  });

  it('counts the nodes that wait for a reboot and those with updates', () => {
    const maintenance = {
      nodes: [
        { node: 'a', newerKernel: '6.8.12-10-pve', pendingUpdates: 4 },
        { node: 'b', pendingUpdates: 2 },
        { node: 'c', pendingUpdates: 0 },
        // Its updates could not be read.
        { node: 'd' },
      ],
    } as unknown as ProxmoxMaintenance;

    expect(countMaintenance(maintenance)).toEqual({
      total: 2,
      reboot: 1,
      updates: 2,
    });
  });

  it('counts the storages that are nearly full or will be soon', () => {
    const storage = (used: number, fullInDays?: number) => ({
      usage: { used, total: 100 },
      ...(fullInDays === undefined
        ? {}
        : { fullAt: NOW / 1000 + fullInDays * DAY }),
    });
    const capacity = {
      storages: [
        storage(95),
        // Nearly full and growing: counted once, as full.
        storage(90, 3),
        storage(50, 12),
        storage(50, 30),
        storage(40, 200),
        storage(89),
        { usage: { used: 0, total: 0 } },
      ],
    } as unknown as ProxmoxCapacity;

    expect(countFullStorages(capacity, NOW)).toEqual({ full: 2, soon: 2 });
  });
});
