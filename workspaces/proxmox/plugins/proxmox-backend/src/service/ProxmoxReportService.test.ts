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

import { mockCredentials } from '@backstage/backend-test-utils';
import {
  ProxmoxInventory,
  ProxmoxReport,
} from '@backstage-community/plugin-proxmox-common';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import {
  createInventory,
  entity,
  GIB,
  HOMELAB,
  OFFICE,
  officeProxmox,
} from './__testUtils__/inventory';

const DAY = 24 * 60 * 60;
const MONTH = 30 * DAY;
/** The time the test inventory makes its reports at. */
const NOW = Date.parse('2026-12-19T10:00:00Z') / 1000;
const backup = (vmid: number | string, daysAgo: number, state?: string) => ({
  volid: `backup/${vmid}/${daysAgo}`,
  vmid,
  ctime: NOW - daysAgo * DAY,
  ...(state ? { verification: { state } } : {}),
});

/** A week of recorded usage at a constant level. */
const week = (cpu: number, mem: number, maxmem: number) => ({
  data: Array.from({ length: 12 }, (_, index) => ({
    time: 1_800_000_000 + index * 1800,
    cpu,
    mem,
    maxmem,
  })),
});

const running = (
  vmid: number,
  name: string,
  maxcpu: number,
  maxmem: number,
) => ({
  type: 'qemu',
  vmid,
  name,
  node: 'pve1',
  status: 'running',
  uptime: MONTH,
  maxcpu,
  mem: maxmem / 2,
  maxmem,
  maxdisk: 32 * GIB,
});

/**
 * One instance with a guest for every finding, and guests that look like
 * one and are not.
 */
function estate(options?: { backupInfo?: boolean; brokenStorage?: boolean }) {
  const proxmox = FakeProxmox.create()
    .on('GET', '/cluster/resources', {
      data: [
        { type: 'node', node: 'pve1', status: 'online', maxcpu: 32 },
        // Idle all week on eight CPUs and 16 GiB.
        running(101, 'web-01', 8, 16 * GIB),
        // Busy; nobody refers to it and no backup job covers it.
        running(102, 'db-01', 4, 8 * GIB),
        // Stopped for who knows how long, with its disk.
        {
          type: 'qemu',
          vmid: 103,
          name: 'old',
          node: 'pve1',
          status: 'stopped',
          maxcpu: 2,
          maxmem: 4 * GIB,
          maxdisk: 32 * GIB,
          pool: 'legacy',
        },
        // Started yesterday: a week cannot be judged.
        { ...running(104, 'fresh', 8, 16 * GIB), uptime: DAY },
        // Nothing to take away from.
        running(105, 'tiny', 1, GIB),
        // Its history cannot be read.
        running(106, 'broken', 4, 8 * GIB),
        // Little CPU, but its memory is in use.
        {
          ...running(201, 'cache-01', 2, 4 * GIB),
          type: 'lxc',
          pool: 'team-a',
          tags: 'cache',
        },
        // Templates are stopped, hold disk and are in no backup job.
        {
          type: 'qemu',
          vmid: 900,
          name: 'debian-12',
          node: 'pve1',
          status: 'stopped',
          template: 1,
          maxdisk: 8 * GIB,
        },
      ],
    })
    .on('GET', '/version', { data: { version: '8.4.1' } })
    .on('GET', '/cluster/status', { data: [] })
    .on('GET', '/nodes/pve1/qemu/101/rrddata', week(0.03, 3.2 * GIB, 16 * GIB))
    .on('GET', '/nodes/pve1/qemu/102/rrddata', week(0.5, 6.4 * GIB, 8 * GIB))
    .on('GET', '/nodes/pve1/qemu/106/rrddata', {
      status: 500,
      raw: 'rrd error',
    })
    .on('GET', '/nodes/pve1/lxc/201/rrddata', week(0.05, 2.4 * GIB, 4 * GIB))
    .on('GET', '/nodes/pve1/storage', {
      data: [
        { storage: 'local', shared: 0, enabled: 1, active: 1 },
        { storage: 'pbs', shared: 1, enabled: 1, active: 1 },
        // Switched off: nothing to read, and nothing wrong.
        { storage: 'retired', shared: 0, enabled: 0, active: 0 },
      ],
    })
    .on('GET', '/nodes/pve1/storage/local/content', {
      data: [
        // 101 was last backed up twelve days ago; 103 never.
        backup(101, 12),
        backup(101, 40),
        backup(102, 30),
        // Yesterday's backup of 104 is in the server, and broken.
        backup(104, 10),
        backup(105, 7),
        backup(106, 1),
      ],
    })
    .on(
      'GET',
      '/nodes/pve1/storage/pbs/content',
      options?.brokenStorage
        ? { status: 500, raw: 'datastore is offline' }
        : {
            data: [
              backup(102, 1, 'ok'),
              backup(104, 1, 'failed'),
              // Some storages report the id as text.
              backup('201', 2),
            ],
          },
    );
  if (options?.backupInfo !== false) {
    proxmox.on('GET', '/cluster/backup-info/not-backed-up', {
      data: [
        { vmid: 102, type: 'qemu' },
        { vmid: 900, type: 'qemu' },
      ],
    });
  }
  return proxmox;
}

const ENTITIES = [
  entity('Component', 'web', { 'proxmox.com/vmid': '101' }),
  entity('Component', 'fresh', { 'proxmox.com/vmid': '104, 105, 106' }),
  entity('Component', 'team-a', { 'proxmox.com/pool': 'team-a' }),
  // What the catalog still believes in.
  entity('Component', 'gone', { 'proxmox.com/vmid': '150' }),
  entity('Component', 'pair', { 'proxmox.com/vmid': '101, 150, 151' }),
  entity('Component', 'ghost-tag', {
    'proxmox.com/tag': 'nothing',
    'proxmox.com/pool': 'team-a',
  }),
  entity('Resource', 'ghost-node', { 'proxmox.com/node': 'pve9' }),
  entity('Component', 'elsewhere', {
    'proxmox.com/instance': 'other.example.com:8006',
    'proxmox.com/vmid': '100',
  }),
  entity('Component', 'typo', { 'proxmox.com/vmid': 'abc' }),
];

const summary = (report: ProxmoxReport) =>
  report.findings.map(
    finding => `${finding.kind}: ${finding.guest?.vmid ?? finding.entityRef}`,
  );
const USER = mockCredentials.user();

describe('ProxmoxReportService', () => {
  it('reports what drifted apart and what holds resources without using them', async () => {
    const proxmox = estate();
    const { reports } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: proxmox },
      entities: ENTITIES,
    });

    const report = await reports.getReport(USER);

    expect(report.generatedAt).toBe('2026-12-19T10:00:00.000Z');
    expect(report.limited).toBeUndefined();
    expect(summary(report)).toEqual([
      'no-entity: 102',
      'no-entity: 103',
      'missing-target: component:default/elsewhere',
      'missing-target: component:default/typo',
      'missing-target: component:default/ghost-tag',
      'missing-target: component:default/gone',
      'missing-target: component:default/pair',
      'missing-target: resource:default/ghost-node',
      'stopped-with-disk: 103',
      'oversized: 101',
      'oversized: 201',
      'no-backup-job: 102',
      'stale-backup: 101',
      'stale-backup: 103',
      'stale-backup: 104',
    ]);

    const of = (kind: string, id: number | string) =>
      report.findings.find(
        finding =>
          finding.kind === kind &&
          (finding.guest?.vmid === id || finding.entityRef === id),
      );
    expect(of('no-entity', 103)).toEqual({
      kind: 'no-entity',
      message: 'No catalog entity refers to this virtual machine.',
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      guest: {
        type: 'vm',
        vmid: 103,
        name: 'old',
        node: 'pve1',
        status: 'stopped',
        pool: 'legacy',
        tags: [],
      },
    });
    expect(of('stopped-with-disk', 103)).toMatchObject({
      message:
        'This virtual machine is stopped and has 32 GiB of disk space allocated.',
      diskSize: 32 * GIB,
    });
    expect(of('oversized', 101)).toMatchObject({
      message:
        'This virtual machine used on average 3 % of its 8 CPUs and 20 % of its 16 GiB of memory over the last week.',
      oversized: ['cpu', 'memory'],
      cpus: 8,
      cpu: expect.closeTo(0.03),
      memory: { used: Math.round(3.2 * GIB), total: 16 * GIB },
    });
    // Its memory is in use; only the CPUs are too many.
    expect(of('oversized', 201)).toMatchObject({
      message:
        'This container used on average 5 % of its 2 CPUs over the last week.',
      oversized: ['cpu'],
      guest: { type: 'container', pool: 'team-a', tags: ['cache'] },
    });
    expect(of('no-backup-job', 102)?.message).toBe(
      'No backup job covers this virtual machine.',
    );

    // The newest backup counts, wherever it is; a broken one does not.
    expect(of('stale-backup', 101)).toMatchObject({
      message: 'The last backup of this virtual machine is 12 days old.',
      lastBackup: NOW - 12 * DAY,
      guest: { vmid: 101, name: 'web-01' },
    });
    expect(of('stale-backup', 104)).toMatchObject({
      message: 'The last backup of this virtual machine is 10 days old.',
      lastBackup: NOW - 10 * DAY,
    });
    expect(of('stale-backup', 103)).toMatchObject({
      message: 'This virtual machine has no backup.',
    });
    expect(of('stale-backup', 103)).not.toHaveProperty('lastBackup');
    expect(
      proxmox.requests
        .map(request => request.path)
        .filter(path => path.includes('/storage'))
        .sort(),
    ).toEqual([
      '/nodes/pve1/storage',
      '/nodes/pve1/storage/local/content',
      '/nodes/pve1/storage/pbs/content',
    ]);

    const missing = Object.fromEntries(
      report.findings
        .filter(finding => finding.kind === 'missing-target')
        .map(finding => [finding.entityRef, finding.message]),
    );
    expect(missing).toEqual({
      'component:default/gone':
        'The entity names the guest 150, which does not exist on "Homelab".',
      'component:default/pair':
        'The entity names the guests 150, 151, which do not exist on "Homelab".',
      'component:default/ghost-tag':
        'The entity selects the tag "nothing" and the pool "team-a", which matches no guest on "Homelab".',
      'resource:default/ghost-node':
        'The entity names the node "pve9", which does not exist on "Homelab".',
      'component:default/elsewhere':
        'The entity names the Proxmox instance "other.example.com:8006", which is not configured.',
      'component:default/typo': expect.stringContaining(
        'has Proxmox annotations that cannot be understood',
      ),
    });
    // An entity of an instance that is not configured belongs to none.
    expect(of('missing-target', 'component:default/elsewhere')?.instance).toBe(
      undefined,
    );
    expect(of('missing-target', 'component:default/gone')).toMatchObject({
      instance: 'pve.example.com:8006',
      connectionTitle: 'Homelab',
    });

    expect(report.warnings).toEqual([
      'The usage history of 1 guest could not be read; it was not checked for size.',
    ]);
    // Only guests that ran all week and have something to give are asked.
    expect(
      proxmox.requests
        .map(request => request.path)
        .filter(path => path.endsWith('/rrddata'))
        .sort(),
    ).toEqual([
      '/nodes/pve1/lxc/201/rrddata',
      '/nodes/pve1/qemu/101/rrddata',
      '/nodes/pve1/qemu/102/rrddata',
      '/nodes/pve1/qemu/106/rrddata',
    ]);
    expect(proxmox.requests.every(request => request.method === 'GET')).toBe(
      true,
    );
  });

  it('says what it could not check instead of guessing', async () => {
    // The office does not answer, and Proxmox does not tell the coverage.
    const down = FakeProxmox.create();
    const { reports, catalog } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: {
        Homelab: estate({ backupInfo: false, brokenStorage: true }),
        Office: down,
      },
      entities: [
        entity('Component', 'files', {
          'proxmox.com/instance': 'Office',
          'proxmox.com/vmid': '100',
        }),
        entity('Component', 'nowhere', { 'proxmox.com/vmid': '101' }),
      ],
    });

    const report = await reports.getReport(USER);
    // The guest of the office may well exist; the entity without an
    // instance cannot be matched with two connections.
    expect(summary(report).filter(line => line.startsWith('missing'))).toEqual([
      'missing-target: component:default/nowhere',
    ]);
    expect(report.findings.find(f => f.entityRef)?.message).toBe(
      'The entity names no Proxmox instance, and 2 are configured.',
    );
    expect(summary(report)).not.toContain('no-backup-job: 102');
    // A storage that did not answer may hold the backup of any guest.
    expect(summary(report).filter(line => /^stale/.test(line))).toEqual([]);
    expect(report.warnings).toEqual([
      expect.stringMatching(
        /^Proxmox instance "Office" could not be read and is not part of the report: /,
      ),
      'Proxmox instance "Homelab" did not say which guests a backup job covers, so none is reported as without one.',
      'The backup storage "pbs" of Proxmox instance "Homelab" could not be read, so none of its guests is reported as without a recent backup.',
      'The usage history of 1 guest could not be read; it was not checked for size.',
    ]);

    // Without the catalog nothing can be said about entities.
    jest
      .spyOn(catalog, 'getEntities')
      .mockRejectedValue(new Error('catalog down'));
    const blind = await reports.getReport(USER);
    expect(
      summary(blind).filter(line => /^(no-entity|missing-target)/.test(line)),
    ).toEqual([]);
    expect(summary(blind)).toContain('stopped-with-disk: 103');
    expect(blind.warnings).toContainEqual(
      expect.stringMatching(
        /^Guests without a catalog entity and entities that point at nothing are not reported\..*catalog down/,
      ),
    );
  });

  it('is about the part of the inventory the caller may see', async () => {
    const proxmox = estate();
    const { reports } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: proxmox, Office: officeProxmox() },
      entities: [
        ...ENTITIES.map(e => ({
          ...e,
          metadata: {
            ...e.metadata,
            annotations: {
              'proxmox.com/instance': 'Homelab',
              ...e.metadata.annotations,
            },
          },
        })),
      ],
    });
    const only =
      (keep: Partial<Record<keyof ProxmoxInventory, (item: any) => boolean>>) =>
      (inventory: ProxmoxInventory): ProxmoxInventory => ({
        ...inventory,
        limited: true,
        instances: inventory.instances.filter(keep.instances ?? (() => false)),
        nodes: [],
        storages: [],
        guests: inventory.guests.filter(keep.guests ?? (() => false)),
      });

    // One pool: its guests, and nothing about entities or other guests.
    const pool = await reports.getReport(USER, {
      filter: only({ guests: guest => guest.pool === 'team-a' }),
    });
    expect(pool.limited).toBe(true);
    expect(summary(pool)).toEqual(['oversized: 201']);
    expect(
      proxmox.requests
        .map(request => request.path)
        .filter(path => path.endsWith('/rrddata')),
    ).toEqual(['/nodes/pve1/lxc/201/rrddata']);

    // One instance: its entities too, judged by all its guests, but not
    // the entity of an instance nobody configured.
    const instance = await reports.getReport(USER, {
      filter: only({
        instances: i => i.connectionTitle === 'Homelab',
        guests: guest => guest.vmid === 103,
      }),
    });
    expect(summary(instance)).toEqual([
      'no-entity: 103',
      'missing-target: component:default/ghost-tag',
      'missing-target: component:default/gone',
      'missing-target: component:default/pair',
      'missing-target: resource:default/ghost-node',
      'stopped-with-disk: 103',
      'stale-backup: 103',
    ]);
  });

  it('reads a shared backup storage once, and a local one on every node', async () => {
    const node = (name: string, status = 'online') => ({
      type: 'node',
      node: name,
      status,
    });
    const storages = {
      data: [
        { storage: 'nfs', shared: 1, enabled: 1, active: 1 },
        { storage: 'local', shared: 0, enabled: 1, active: 1 },
      ],
    };
    const proxmox = FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          node('pve1'),
          node('pve2'),
          node('pve3'),
          // Cannot be asked for its storages, and is not.
          node('pve4', 'offline'),
          // The token may not audit it; it is asked all the same.
          node('pve5', 'unknown'),
          { type: 'qemu', vmid: 101, node: 'pve1', status: 'stopped' },
          { type: 'lxc', vmid: 202, node: 'pve2', status: 'stopped' },
          { type: 'qemu', vmid: 303, node: 'pve3', status: 'stopped' },
        ],
      })
      .on('GET', '/version', { data: { version: '8.4.1' } })
      .on('GET', '/cluster/status', { data: [] })
      .on('GET', '/cluster/backup-info/not-backed-up', { data: [] })
      .on('GET', '/nodes/pve1/storage', storages)
      .on('GET', '/nodes/pve2/storage', storages)
      .on('GET', '/nodes/pve3/storage', storages)
      .on('GET', '/nodes/pve5/storage', { data: [] })
      .on('GET', '/nodes/pve1/storage/nfs/content', {
        data: [backup(101, 2), backup(202, 9)],
      })
      .on('GET', '/nodes/pve1/storage/local/content', { data: [] })
      .on('GET', '/nodes/pve2/storage/local/content', { data: [] })
      // The backup of 303 lies on another node than 303 runs on.
      .on('GET', '/nodes/pve3/storage/local/content', {
        data: [backup(303, 3)],
      });
    const { reports } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: proxmox },
      entities: [],
    });

    const report = await reports.getReport(USER);

    expect(summary(report).filter(line => /^stale/.test(line))).toEqual([
      'stale-backup: 202',
    ]);
    expect(report.warnings).toEqual([]);
    expect(proxmox.requestsFor('GET', '/nodes/pve5/storage')).toHaveLength(1);
    expect(proxmox.requestsFor('GET', '/nodes/pve4/storage')).toHaveLength(0);
    expect(
      proxmox.requests
        .map(request => request.path)
        .filter(path => path.endsWith('/content'))
        .sort(),
    ).toEqual([
      '/nodes/pve1/storage/local/content',
      '/nodes/pve1/storage/nfs/content',
      '/nodes/pve2/storage/local/content',
      '/nodes/pve3/storage/local/content',
    ]);
  });

  it('does not call a guest unprotected when no node can be asked for backups', async () => {
    const proxmox = FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          { type: 'node', node: 'pve1', status: 'offline' },
          { type: 'qemu', vmid: 101, node: 'pve1', status: 'stopped' },
        ],
      })
      .on('GET', '/version', { data: { version: '8.4.1' } })
      .on('GET', '/cluster/status', { data: [] })
      .on('GET', '/cluster/backup-info/not-backed-up', { data: [] });
    const { reports } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: proxmox },
      entities: [],
    });

    const report = await reports.getReport(USER);

    expect(summary(report).filter(line => /^stale/.test(line))).toEqual([]);
    expect(report.warnings).toEqual([
      'No node of Proxmox instance "Homelab" could be asked for its backup storages, so none of its guests is reported as without a recent backup.',
    ]);
  });
});
