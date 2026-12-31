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
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { createInventory, HOMELAB, OFFICE } from './__testUtils__/inventory';
import {
  isNewerKernel,
  newestInstalledKernel,
  runningKernelOf,
} from './ProxmoxMaintenanceService';
import { filterInventory } from './ProxmoxPermissionResources';

const USER = mockCredentials.user();

const kernel = (release: string, state = 'Installed', signed = true) => ({
  Package: `proxmox-kernel-${release}${signed ? '-signed' : ''}`,
  CurrentState: state,
});
const guest = (vmid: number, node: string, status: string, more?: object) => ({
  type: 'qemu',
  vmid,
  node,
  status,
  ...more,
});

function cluster() {
  return (
    FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          { type: 'node', node: 'pve1', status: 'online', uptime: 100 },
          { type: 'node', node: 'pve2', status: 'online' },
          { type: 'node', node: 'pve3', status: 'online' },
          { type: 'node', node: 'pve4', status: 'offline' },
          guest(101, 'pve1', 'running'),
          guest(102, 'pve1', 'running'),
          guest(103, 'pve1', 'stopped'),
          guest(900, 'pve1', 'stopped', { template: 1 }),
          guest(401, 'pve4', 'stopped'),
        ],
      })
      .on('GET', '/version', { data: { version: '8.4.1' } })
      .on('GET', '/cluster/status', {
        data: [{ type: 'cluster', name: 'lab' }],
      })
      .on('GET', '/cluster/backup-info/not-backed-up', { data: [] })
      // Installed a new kernel and still runs the old one.
      .on('GET', '/nodes/pve1/status', {
        data: {
          pveversion: 'pve-manager/8.4.1/2a5fa54a8503f96d',
          uptime: 40 * 24 * 3600,
          kversion: 'Linux 6.8.12-4-pve #1 SMP PREEMPT_DYNAMIC',
          'current-kernel': { release: '6.8.12-4-pve' },
        },
      })
      .on('GET', '/nodes/pve1/apt/versions', {
        data: [
          { Package: 'proxmox-ve', CurrentState: 'Installed' },
          { Package: 'proxmox-kernel-6.8', CurrentState: 'Installed' },
          kernel('6.8.12-4-pve'),
          kernel('6.8.12-10-pve'),
          kernel('6.8.12-9-pve'),
          // Downloaded, not installed.
          kernel('6.14.0-1-pve', 'NotInstalled'),
        ],
      })
      .on('GET', '/nodes/pve1/apt/update', {
        data: Array.from({ length: 12 }, (_, i) => ({ Package: `pkg-${i}` })),
      })
      // Up to date: runs its newest kernel and keeps an older one around.
      .on('GET', '/nodes/pve2/status', {
        data: {
          pveversion: 'pve-manager/8.4.5/abc',
          uptime: 3600,
          // An older Proxmox VE says the kernel in one line only.
          kversion: 'Linux 6.8.12-10-pve #1 SMP PREEMPT_DYNAMIC',
        },
      })
      .on('GET', '/nodes/pve2/apt/versions', {
        data: [kernel('6.8.12-10-pve'), kernel('6.8.12-4-pve')],
      })
      .on('GET', '/nodes/pve2/apt/update', { data: [] })
      // Does not answer about itself.
      .on('GET', '/nodes/pve3/status', { status: 500, raw: 'pve3 timed out' })
      .on('GET', '/nodes/pve3/apt/versions', {
        status: 500,
        raw: 'pve3 timed out',
      })
      .on('GET', '/nodes/pve3/apt/update', { data: [{ Package: 'one' }] })
  );
}

describe('ProxmoxMaintenanceService', () => {
  it('says which nodes have updates pending and which wait for a reboot', async () => {
    const proxmox = cluster();
    const { maintenance } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: proxmox, Office: FakeProxmox.create() },
    });

    const answer = await maintenance.getMaintenance(USER);

    expect(answer.generatedAt).toBe('2026-12-19T10:00:00.000Z');
    expect(answer.limited).toBeUndefined();
    expect(answer.nodes).toEqual([
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        node: 'pve1',
        status: 'online',
        version: '8.4.1',
        uptime: 40 * 24 * 3600,
        runningKernel: '6.8.12-4-pve',
        // The newest by number, not by name: 10 is after 9.
        newerKernel: '6.8.12-10-pve',
        pendingUpdates: 12,
        // The template is no guest to move.
        guests: 3,
        runningGuests: 2,
      },
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        node: 'pve2',
        status: 'online',
        version: '8.4.5',
        uptime: 3600,
        runningKernel: '6.8.12-10-pve',
        pendingUpdates: 0,
        guests: 0,
        runningGuests: 0,
      },
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        node: 'pve3',
        status: 'online',
        pendingUpdates: 1,
        guests: 0,
        runningGuests: 0,
      },
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        node: 'pve4',
        status: 'offline',
        guests: 1,
        runningGuests: 0,
      },
    ]);
    expect(answer.warnings).toEqual([
      expect.stringMatching(
        /^Proxmox instance "Office" could not be read and is not part of the list: /,
      ),
      'The status of the node pve3 on "Homelab" could not be read: pve3 timed out',
      'The installed packages of the node pve3 on "Homelab" could not be read: pve3 timed out',
    ]);
    // The node that is down is not asked.
    expect(
      proxmox.requests.filter(request =>
        request.path.startsWith('/nodes/pve4'),
      ),
    ).toEqual([]);
    expect(proxmox.requests.every(request => request.method === 'GET')).toBe(
      true,
    );
  });

  it('says once what the token may not read, and lists what the caller may see', async () => {
    const refusing = FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          { type: 'node', node: 'pve1', status: 'unknown' },
          { type: 'node', node: 'pve2', status: 'unknown' },
        ],
      })
      .on('GET', '/version', { data: { version: '8.4.1' } })
      .on('GET', '/cluster/status', { data: [] });
    for (const node of ['pve1', 'pve2']) {
      refusing
        .on('GET', `/nodes/${node}/status`, {
          data: { pveversion: 'pve-manager/8.4.1/x', kversion: 'Linux 7.1.0' },
        })
        // A node without kernel packages: nothing to compare with.
        .on('GET', `/nodes/${node}/apt/versions`, {
          data: [{ Package: 'pve-manager', CurrentState: 'Installed' }],
        })
        .on('GET', `/nodes/${node}/apt/update`, {
          status: 403,
          raw: 'Permission check failed (/nodes/pve, Sys.Modify)',
        });
    }
    const { maintenance } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: refusing },
    });

    const answer = await maintenance.getMaintenance(USER);
    expect(answer.nodes).toEqual([
      expect.objectContaining({ node: 'pve1', runningKernel: '7.1.0' }),
      expect.objectContaining({ node: 'pve2', version: '8.4.1' }),
    ]);
    for (const node of answer.nodes) {
      expect(node).not.toHaveProperty('pendingUpdates');
      expect(node).not.toHaveProperty('newerKernel');
    }
    expect(answer.warnings).toEqual([
      'The Proxmox connection is not permitted to read the pending updates of every node; Proxmox VE asks for the privilege Sys.Modify for that.',
    ]);

    const limited = await maintenance.getMaintenance(USER, {
      filter: inventory =>
        filterInventory(
          inventory,
          resource => resource.kind === 'node' && resource.node === 'pve2',
        ),
    });
    expect(limited.limited).toBe(true);
    expect(limited.nodes.map(node => node.node)).toEqual(['pve2']);
  });

  it('compares kernels by their numbers', () => {
    expect(isNewerKernel('6.8.12-10-pve', '6.8.12-9-pve')).toBe(true);
    expect(isNewerKernel('6.14.0-1-pve', '6.8.12-10-pve')).toBe(true);
    expect(isNewerKernel('6.8.12-4-pve', '6.8.12-4-pve')).toBe(false);
    expect(isNewerKernel('5.15.158-2-pve', '6.2.16-3-pve')).toBe(false);

    expect(
      newestInstalledKernel([
        { Package: 'pve-kernel-5.15.158-2-pve', CurrentState: 'Installed' },
        { Package: 'pve-kernel-5.15', CurrentState: 'Installed' },
        kernel('6.2.16-3-pve', 'Installed', false),
        kernel('6.5.0-1-pve', 'ConfigFiles'),
        { Package: 'proxmox-kernel-helper', CurrentState: 'Installed' },
      ]),
    ).toBe('6.2.16-3-pve');
    expect(newestInstalledKernel([])).toBeUndefined();
    expect(newestInstalledKernel(undefined)).toBeUndefined();

    expect(runningKernelOf({ kversion: 'Linux 6.8.4-2-pve #1 SMP' })).toBe(
      '6.8.4-2-pve',
    );
    expect(runningKernelOf({})).toBeUndefined();
    expect(runningKernelOf(undefined)).toBeUndefined();
  });
});
