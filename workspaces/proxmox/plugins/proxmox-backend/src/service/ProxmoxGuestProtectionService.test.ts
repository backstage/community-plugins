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
  createInventory,
  HOMELAB,
  SECRET,
  shopProxmox,
} from './__testUtils__/inventory';

const VM = '/nodes/pve1/qemu/101';
const STORAGES = '/nodes/pve1/storage';
const NOT_BACKED_UP = '/cluster/backup-info/not-backed-up';
const DAY = 24 * 3600;
const NOW = 1_800_000_000;

/** The shop guests, of which 101 has snapshots and backups in two storages. */
function protectedShop() {
  return shopProxmox()
    .on('GET', `${VM}/snapshot`, {
      data: [
        { name: 'current', description: 'You are here!', running: 1 },
        {
          name: 'clean',
          snaptime: NOW - 7 * DAY,
          description: 'Fresh install\n',
        },
        {
          name: 'before-upgrade',
          snaptime: NOW - DAY,
          description: '',
          parent: 'clean',
          vmstate: 1,
        },
      ],
    })
    .on('GET', STORAGES, {
      data: [
        { storage: 'nas', enabled: 1, active: 1, content: 'backup' },
        { storage: 'local', enabled: 1, active: 1, content: 'backup,iso' },
        { storage: 'off', enabled: 0, active: 0, content: 'backup' },
        { storage: 'down', enabled: 1, active: 0, content: 'backup' },
      ],
    })
    .on('GET', `${STORAGES}/nas/content`, {
      data: [
        {
          volid: 'nas:backup/vzdump-qemu-101-old.vma.zst',
          ctime: NOW - 8 * DAY,
          size: 1024,
          format: 'vma.zst',
          protected: 1,
          notes: 'before the migration\n',
        },
        {
          volid: 'nas:backup/vm/101/today',
          ctime: NOW,
          size: 4096,
          format: 'pbs-vm',
          verification: { state: 'ok', upid: 'UPID:x' },
        },
      ],
    })
    .on('GET', `${STORAGES}/local/content`, {
      data: [
        {
          volid: 'local:backup/vzdump-qemu-101-yesterday.vma.zst',
          ctime: NOW - DAY,
          size: 2048,
          format: 'vma.zst',
        },
      ],
    })
    .on('GET', NOT_BACKED_UP, {
      data: [
        { vmid: 102, type: 'qemu', name: 'db-01' },
        { vmid: '201', type: 'lxc', name: 'cache-01' },
      ],
    });
}

function setup(proxmox = protectedShop()) {
  const { protection } = createInventory({
    connections: [HOMELAB],
    proxmox: { Homelab: proxmox },
  });
  return { proxmox, protection };
}

describe('ProxmoxGuestProtectionService', () => {
  it('lists snapshots and backups newest first and says that a backup job covers the guest', async () => {
    const { proxmox, protection } = setup();

    await expect(protection.getProtection({ vmid: 101 })).resolves.toEqual({
      type: 'vm',
      vmid: 101,
      name: 'web-01',
      template: false,
      // Without the entry of the current state.
      snapshots: [
        {
          name: 'before-upgrade',
          time: NOW - DAY,
          parent: 'clean',
          withMemory: true,
        },
        { name: 'clean', time: NOW - 7 * DAY, description: 'Fresh install' },
      ],
      // From both storages, in one order.
      backups: [
        {
          volumeId: 'nas:backup/vm/101/today',
          storage: 'nas',
          time: NOW,
          size: 4096,
          format: 'pbs-vm',
          verification: 'ok',
        },
        {
          volumeId: 'local:backup/vzdump-qemu-101-yesterday.vma.zst',
          storage: 'local',
          time: NOW - DAY,
          size: 2048,
          format: 'vma.zst',
        },
        {
          volumeId: 'nas:backup/vzdump-qemu-101-old.vma.zst',
          storage: 'nas',
          time: NOW - 8 * DAY,
          size: 1024,
          format: 'vma.zst',
          notes: 'before the migration',
          protected: true,
        },
      ],
      backupJob: true,
      warnings: [],
    });

    // Only reads; the storages are asked for the archives of this guest, and
    // those that are disabled or not active are not asked at all.
    expect(proxmox.requests.every(r => r.method === 'GET')).toBe(true);
    expect(proxmox.requests.map(r => r.path).sort()).toEqual(
      [
        '/cluster/resources',
        `${VM}/snapshot`,
        STORAGES,
        `${STORAGES}/local/content`,
        `${STORAGES}/nas/content`,
        NOT_BACKED_UP,
      ].sort(),
    );
    expect(
      Object.fromEntries(proxmox.requestsFor('GET', STORAGES)[0].query),
    ).toEqual({ content: 'backup' });
    expect(
      Object.fromEntries(
        proxmox.requestsFor('GET', `${STORAGES}/nas/content`)[0].query,
      ),
    ).toEqual({ content: 'backup', vmid: '101' });
  });

  it('reports a guest without snapshots, backups and backup job, whether it runs or not', async () => {
    const proxmox = protectedShop()
      .on('GET', '/nodes/pve2/qemu/102/snapshot', {
        data: [{ name: 'current', description: 'You are here!' }],
      })
      .on('GET', '/nodes/pve2/storage', { data: [] })
      .on('GET', '/nodes/pve1/lxc/201/snapshot', { data: [] })
      .on('GET', `${STORAGES}/nas/content`, { data: [] })
      .on('GET', `${STORAGES}/local/content`, { data: null });
    const { protection } = setup(proxmox);

    // A stopped virtual machine on a node without backup storages.
    await expect(protection.getProtection({ vmid: 102 })).resolves.toEqual({
      type: 'vm',
      vmid: 102,
      name: 'db-01',
      template: false,
      snapshots: [],
      backups: [],
      backupJob: false,
      warnings: [],
    });
    // A running container; Proxmox gave its id as text.
    await expect(
      protection.getProtection({ vmid: 201 }),
    ).resolves.toMatchObject({
      type: 'container',
      snapshots: [],
      backups: [],
      backupJob: false,
      warnings: [],
    });
  });

  it('names the parts that cannot be read and answers with the rest', async () => {
    const proxmox = protectedShop()
      .on('GET', `${VM}/snapshot`, { status: 403, raw: `no ${SECRET}` })
      .on('GET', `${STORAGES}/nas/content`, {
        status: 500,
        raw: 'storage nas is not online',
      })
      .on('GET', NOT_BACKED_UP, {
        status: 403,
        raw: 'Permission check failed (/, Sys.Audit)',
      });
    const { protection } = setup(proxmox);

    const partial = await protection.getProtection({ vmid: 101 });
    expect(partial.snapshots).toEqual([]);
    expect(partial.backups.map(backup => backup.storage)).toEqual(['local']);
    // Not known is not the same as "no job".
    expect(partial).not.toHaveProperty('backupJob');
    expect(partial.warnings).toEqual([
      {
        part: 'snapshots',
        message: expect.stringMatching(
          /^The snapshots could not be read: .*not permitted.*HTTP 403/,
        ),
      },
      {
        part: 'backups',
        message: expect.stringMatching(
          /^The backups in the storage "nas" could not be read: .*storage nas is not online/,
        ),
      },
      {
        part: 'backup-job',
        message: expect.stringMatching(
          /^Whether a backup job covers the guest could not be read: .*Sys\.Audit/,
        ),
      },
    ]);
    expect(JSON.stringify(partial)).not.toContain(SECRET);

    // Not even the list of storages.
    proxmox.on('GET', STORAGES, { status: 595, raw: 'no route to host' });
    const noStorages = await protection.getProtection({ vmid: 101 });
    expect(noStorages.backups).toEqual([]);
    expect(noStorages.warnings.map(warning => warning.message)).toContainEqual(
      expect.stringMatching(
        /^The backup storages of the node "pve1" could not be read: .*no route to host/,
      ),
    );

    // A guest that does not exist is an error, not an empty answer.
    await expect(protection.getProtection({ vmid: 999 })).rejects.toMatchObject(
      {
        name: 'NotFoundError',
        message:
          'Proxmox connection "Homelab" has no virtual machine or container with the id 999',
      },
    );
  });
});
