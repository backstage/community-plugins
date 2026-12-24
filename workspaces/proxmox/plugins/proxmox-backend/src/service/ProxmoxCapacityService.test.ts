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
import { ProxmoxInventory } from '@backstage-community/plugin-proxmox-common';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import {
  createInventory,
  GIB,
  HOMELAB,
  OFFICE,
} from './__testUtils__/inventory';
import { growthPerSecond } from './ProxmoxCapacityService';
import { filterInventory } from './ProxmoxPermissionResources';

const DAY = 24 * 60 * 60;
const NOW = Date.parse('2026-12-19T10:00:00Z') / 1000;
const USER = mockCredentials.user();

/** A recorded history: `days` days up to now, growing by `perDay`. */
const history = (days: number, usedNow: number, perDay: number) => ({
  data: Array.from({ length: days * 4 + 1 }, (_, index) => {
    const time = NOW - days * DAY + index * (DAY / 4);
    return {
      time,
      used: usedNow - ((NOW - time) / DAY) * perDay,
      total: 100 * GIB,
    };
  }),
});

const guest = (
  vmid: number,
  node: string,
  status: string,
  maxcpu: number,
  memoryGib: number,
  more?: object,
) => ({
  type: 'qemu',
  vmid,
  node,
  status,
  maxcpu,
  // A stopped guest uses none of its memory.
  mem: status === 'running' ? GIB : 0,
  maxmem: memoryGib * GIB,
  ...more,
});

const storage = (
  node: string,
  name: string,
  usedGib: number,
  more?: object,
) => ({
  type: 'storage',
  node,
  storage: name,
  status: 'available',
  plugintype: 'dir',
  disk: usedGib * GIB,
  maxdisk: 100 * GIB,
  ...more,
});

function cluster() {
  return FakeProxmox.create()
    .on('GET', '/cluster/resources', {
      data: [
        {
          type: 'node',
          node: 'pve1',
          status: 'online',
          maxcpu: 8,
          cpu: 0.5,
          mem: 40 * GIB,
          maxmem: 64 * GIB,
        },
        {
          type: 'node',
          node: 'pve2',
          status: 'online',
          maxcpu: 16,
          cpu: 0.25,
          mem: 8 * GIB,
          maxmem: 32 * GIB,
        },
        { type: 'node', node: 'pve3', status: 'offline' },
        // Three running guests on eight CPUs, and one that is stopped.
        guest(101, 'pve1', 'running', 4, 16),
        guest(102, 'pve1', 'running', 4, 16),
        { ...guest(103, 'pve1', 'running', 4, 16), type: 'lxc' },
        guest(104, 'pve1', 'stopped', 2, 8),
        // A template promises nothing.
        guest(900, 'pve1', 'stopped', 4, 8, { template: 1 }),
        // More memory than the node has.
        guest(201, 'pve2', 'running', 2, 48),
        storage('pve1', 'local', 70),
        storage('pve2', 'local', 90),
        storage('pve1', 'nfs', 50, { shared: 1 }),
        storage('pve2', 'nfs', 50, { shared: 1 }),
        storage('pve1', 'fresh', 10),
        storage('pve1', 'broken', 10),
        // Only on the node that is down: nobody to ask.
        storage('pve3', 'local', 10),
        // Reports no sizes: nothing to say about it.
        { type: 'storage', node: 'pve2', storage: 'off' },
      ],
    })
    .on('GET', '/version', { data: { version: '8.4.1' } })
    .on('GET', '/cluster/status', {
      data: [{ type: 'cluster', name: 'lab' }],
    })
    .on('GET', '/cluster/backup-info/not-backed-up', { data: [] })
    .on('GET', '/nodes/pve1/storage/local/rrddata', history(30, 70 * GIB, GIB))
    .on(
      'GET',
      '/nodes/pve2/storage/local/rrddata',
      history(30, 90 * GIB, -GIB / 2),
    )
    .on('GET', '/nodes/pve1/storage/nfs/rrddata', history(30, 50 * GIB, 0))
    .on('GET', '/nodes/pve1/storage/fresh/rrddata', history(2, 10 * GIB, GIB))
    .on('GET', '/nodes/pve1/storage/broken/rrddata', {
      status: 500,
      raw: 'rrd error',
    });
}

describe('ProxmoxCapacityService', () => {
  it('sums up what is promised on each node and instance, and says when the storages are full', async () => {
    const proxmox = cluster();
    const { capacity } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: proxmox },
    });

    const answer = await capacity.getCapacity(USER);

    expect(answer.generatedAt).toBe('2026-12-19T10:00:00.000Z');
    expect(answer.limited).toBeUndefined();
    expect(answer.nodes).toEqual([
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        node: 'pve1',
        status: 'online',
        cpus: 8,
        cpu: 0.5,
        memory: { used: 40 * GIB, total: 64 * GIB },
        guests: 4,
        runningGuests: 3,
        assignedCpus: 12,
        assignedMemory: 48 * GIB,
        configuredCpus: 14,
        configuredMemory: 56 * GIB,
      },
      expect.objectContaining({
        node: 'pve2',
        cpus: 16,
        guests: 1,
        assignedCpus: 2,
        assignedMemory: 48 * GIB,
        memory: { used: 8 * GIB, total: 32 * GIB },
      }),
      expect.objectContaining({
        node: 'pve3',
        status: 'offline',
        guests: 0,
        assignedCpus: 0,
      }),
    ]);
    expect(answer.instances).toEqual([
      expect.objectContaining({
        connectionTitle: 'Homelab',
        nodeCount: 3,
        cpus: 24,
        memory: { used: 48 * GIB, total: 96 * GIB },
        guests: 5,
        runningGuests: 4,
        assignedCpus: 14,
        assignedMemory: 96 * GIB,
        configuredCpus: 16,
        configuredMemory: 104 * GIB,
      }),
    ]);

    const storages = Object.fromEntries(
      answer.storages.map(s => [`${s.nodes.join('+')}/${s.storage}`, s]),
    );
    expect(Object.keys(storages).sort()).toEqual([
      'pve1+pve2/nfs',
      'pve1/broken',
      'pve1/fresh',
      'pve1/local',
      'pve2/local',
      'pve3/local',
    ]);
    // 30 GiB left at 1 GiB a day.
    expect(storages['pve1/local']).toEqual({
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      storage: 'local',
      nodes: ['pve1'],
      shared: false,
      type: 'dir',
      usage: { used: 70 * GIB, total: 100 * GIB },
      growthPerDay: GIB,
      fullAt: NOW + 30 * DAY,
    });
    // Shrinking, and not growing: no day they are full.
    expect(storages['pve2/local'].growthPerDay).toBe(-GIB / 2);
    expect(storages['pve2/local']).not.toHaveProperty('fullAt');
    expect(storages['pve1+pve2/nfs']).toMatchObject({
      shared: true,
      growthPerDay: 0,
    });
    expect(storages['pve1+pve2/nfs']).not.toHaveProperty('fullAt');
    // Two days say nothing about a month.
    for (const name of ['pve1/fresh', 'pve1/broken', 'pve3/local']) {
      expect(storages[name]).not.toHaveProperty('growthPerDay');
      expect(storages[name]).not.toHaveProperty('fullAt');
    }

    expect(answer.warnings).toEqual([
      'The usage history of 1 storage could not be read; it has no forecast.',
    ]);
    // The shared storage is asked once, the one of the offline node never.
    expect(
      proxmox.requests
        .map(request => request.path)
        .filter(path => path.endsWith('/rrddata'))
        .sort(),
    ).toEqual([
      '/nodes/pve1/storage/broken/rrddata',
      '/nodes/pve1/storage/fresh/rrddata',
      '/nodes/pve1/storage/local/rrddata',
      '/nodes/pve1/storage/nfs/rrddata',
      '/nodes/pve2/storage/local/rrddata',
    ]);
    expect(
      Object.fromEntries(
        proxmox.requestsFor('GET', '/nodes/pve1/storage/local/rrddata')[0]
          .query,
      ),
    ).toMatchObject({ timeframe: 'month', cf: 'AVERAGE' });
    expect(proxmox.requests.every(request => request.method === 'GET')).toBe(
      true,
    );
  });

  it('lists what the caller may see, with the figures of all guests, and names an instance that does not answer', async () => {
    const { capacity } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: cluster(), Office: FakeProxmox.create() },
    });

    const everything = await capacity.getCapacity(USER);
    expect(everything.instances.map(i => i.connectionTitle)).toEqual([
      'Homelab',
    ]);
    expect(everything.warnings).toContainEqual(
      expect.stringMatching(
        /^Proxmox instance "Office" could not be read and is not part of the figures: /,
      ),
    );

    // One node and its storages; no guest at all.
    const limited = await capacity.getCapacity(USER, {
      filter: (inventory: ProxmoxInventory) =>
        filterInventory(
          inventory,
          resource =>
            (resource.kind === 'node' && resource.node === 'pve1') ||
            (resource.kind === 'storage' && resource.storage === 'nfs'),
        ),
    });
    expect(limited.limited).toBe(true);
    expect(limited.instances).toEqual([]);
    expect(limited.nodes).toEqual([
      expect.objectContaining({ node: 'pve1', guests: 4, assignedCpus: 12 }),
    ]);
    expect(limited.storages.map(s => s.storage)).toEqual(['nfs']);
    expect(limited.warnings).toEqual([]);
  });

  it('finds the trend of a history, and none in too little of one', () => {
    const row = (day: number, used: unknown) => ({
      time: NOW + day * DAY,
      used,
    });
    const steady = Array.from({ length: 12 }, (_, day) => row(day, day * 10));
    expect(growthPerSecond(steady)! * DAY).toBeCloseTo(10);
    // Noise around a line is still that line; gaps are skipped.
    const noisy = steady.map((point, index) => ({
      ...point,
      used: (point.used as number) + (index % 2 ? 3 : -3),
    }));
    expect(growthPerSecond([...noisy, row(12, null), {}])! * DAY).toBeCloseTo(
      10,
      0,
    );

    expect(growthPerSecond(steady.slice(0, 9))).toBeUndefined();
    expect(
      growthPerSecond(
        Array.from({ length: 48 }, (_, hour) => row(hour / 24, hour)),
      ),
    ).toBeUndefined();
    expect(growthPerSecond(undefined)).toBeUndefined();
    expect(growthPerSecond(null)).toBeUndefined();
  });
});
