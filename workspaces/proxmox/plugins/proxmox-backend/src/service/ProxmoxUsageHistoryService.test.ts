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

import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import {
  createInventory,
  GIB,
  GUEST_RRD,
  HOMELAB,
  homelabProxmox,
  NODE_RRD,
  SECRET,
  shopProxmox,
} from './__testUtils__/inventory';
import {
  aggregateUsagePoints,
  toUsagePoints,
} from './ProxmoxUsageHistoryService';

const HOST = 'pve.example.com:8006';

function setup(proxmox: FakeProxmox = homelabProxmox()) {
  const { usage, requests } = createInventory({
    connections: [HOMELAB],
    proxmox: { Homelab: proxmox },
  });
  return { usage, requests };
}

describe('toUsagePoints', () => {
  it('maps the rows of a guest, oldest first, and leaves out what was not recorded', () => {
    expect(toUsagePoints(GUEST_RRD, 'guest')).toEqual([
      {
        time: 1_800_000_000,
        cpu: 0.25,
        cpus: 4,
        memoryUsed: GIB,
        memoryTotal: 4 * GIB,
        // A disk usage of 0 is "not known" for a virtual machine.
        diskTotal: 32 * GIB,
        netIn: 1000,
        netOut: 500,
        diskRead: 0,
        diskWrite: 0,
      },
      expect.objectContaining({ time: 1_800_000_060, cpu: 0.5, netIn: 2000 }),
    ]);

    // A stopped guest only has its totals; null and NaN are not values.
    expect(
      toUsagePoints(
        [
          { time: 60, maxcpu: 2, maxmem: 2 * GIB, maxdisk: 0, disk: 0 },
          { time: 120, cpu: null, mem: Number.NaN, maxcpu: 2, netin: '5' },
          { cpu: 1 },
          { time: 'soon', cpu: 1 },
        ],
        'guest',
      ),
    ).toEqual([
      { time: 60, cpus: 2, memoryTotal: 2 * GIB, diskTotal: 0 },
      { time: 120, cpus: 2 },
    ]);

    // A container does report its disk.
    expect(
      toUsagePoints([{ time: 60, disk: GIB, maxdisk: 8 * GIB }], 'guest'),
    ).toEqual([{ time: 60, diskUsed: GIB, diskTotal: 8 * GIB }]);

    expect(toUsagePoints(null, 'guest')).toEqual([]);
    expect(toUsagePoints(undefined, 'node')).toEqual([]);
  });

  it('maps the rows of a node and ignores fields it does not know', () => {
    expect(toUsagePoints(NODE_RRD, 'node')).toEqual([
      {
        time: 1_800_000_000,
        cpu: 0.5,
        cpus: 8,
        ioWait: 0.02,
        loadAverage: 1.5,
        memoryUsed: 8 * GIB,
        memoryTotal: 32 * GIB,
        swapUsed: 0,
        swapTotal: 8 * GIB,
        diskUsed: 10 * GIB,
        diskTotal: 100 * GIB,
        netIn: 3000,
        netOut: 4000,
      },
      {
        time: 1_800_000_060,
        cpu: 0.75,
        cpus: 8,
        memoryUsed: 9 * GIB,
        memoryTotal: 32 * GIB,
      },
    ]);
  });
});

describe('aggregateUsagePoints', () => {
  it('adds up the nodes per minute and weights CPU figures by the CPUs', () => {
    expect(
      aggregateUsagePoints([
        [
          {
            time: 600,
            cpu: 0.5,
            cpus: 8,
            ioWait: 0.1,
            loadAverage: 2,
            memoryUsed: 8 * GIB,
            memoryTotal: 32 * GIB,
            netIn: 100,
          },
          { time: 660, cpu: 1, cpus: 8 },
        ],
        [
          // Recorded a few seconds apart, the same minute.
          {
            time: 605,
            cpu: 0,
            cpus: 8,
            ioWait: 0,
            loadAverage: 1,
            memoryUsed: 4 * GIB,
            memoryTotal: 32 * GIB,
            netIn: 50,
          },
        ],
        [],
      ]),
    ).toEqual([
      {
        time: 600,
        cpu: 0.25,
        cpus: 16,
        ioWait: 0.05,
        memoryUsed: 12 * GIB,
        memoryTotal: 64 * GIB,
        netIn: 150,
      },
      { time: 660, cpu: 1, cpus: 8 },
    ]);

    // A node with unequal weight, and one without a CPU count.
    expect(
      aggregateUsagePoints([
        [{ time: 60, cpu: 1, cpus: 4 }],
        [{ time: 60, cpu: 0, cpus: 12 }],
        [{ time: 60, cpu: 1 }],
      ]),
    ).toEqual([{ time: 60, cpu: 0.25, cpus: 16 }]);
    expect(aggregateUsagePoints([])).toEqual([]);
  });
});

describe('ProxmoxUsageHistoryService', () => {
  it('reads the history of a guest and of a node with read requests only', async () => {
    const { usage, requests } = setup();

    await expect(
      usage.getHistory({ instance: HOST, kind: 'guest', vmid: 100 }),
    ).resolves.toEqual({
      type: 'vm',
      timeframe: 'hour',
      points: [
        expect.objectContaining({ time: 1_800_000_000, cpu: 0.25 }),
        expect.objectContaining({ time: 1_800_000_060, cpu: 0.5 }),
      ],
    });
    const rrd = requests().find(request => request.path.endsWith('/rrddata'));
    expect(rrd?.path).toBe('/nodes/pve1/qemu/100/rrddata');
    expect(rrd?.query.get('timeframe')).toBe('hour');
    expect(rrd?.query.get('cf')).toBe('AVERAGE');

    // Without an instance, the only connection is used.
    await expect(
      usage.getHistory({ kind: 'node', node: 'pve1' }),
    ).resolves.toMatchObject({
      type: 'node',
      points: [{ time: 1_800_000_000, loadAverage: 1.5 }, { cpu: 0.75 }],
    });

    expect(requests().every(request => request.method === 'GET')).toBe(true);
  });

  it('reads a longer timeframe for a guest, a node and an instance', async () => {
    const { usage, requests } = setup();
    const asked = () =>
      requests()
        .filter(request => request.path.endsWith('/rrddata'))
        .map(request => [
          request.path,
          request.query.get('timeframe'),
          request.query.get('cf'),
        ]);

    await expect(
      usage.getHistory(
        { instance: HOST, kind: 'guest', vmid: 100 },
        { timeframe: 'week' },
      ),
    ).resolves.toMatchObject({ type: 'vm', timeframe: 'week' });
    await expect(
      usage.getHistory(
        { instance: HOST, kind: 'node', node: 'pve1' },
        { timeframe: 'year' },
      ),
    ).resolves.toMatchObject({ type: 'node', timeframe: 'year' });
    expect(asked()).toEqual([
      ['/nodes/pve1/qemu/100/rrddata', 'week', 'AVERAGE'],
      ['/nodes/pve1/rrddata', 'year', 'AVERAGE'],
    ]);

    // The nodes of an instance are all asked for the same timeframe, and
    // their points still meet.
    const instance = await usage.getHistory(
      { instance: HOST, kind: 'instance' },
      { timeframe: 'month' },
    );
    expect(instance).toMatchObject({ type: 'instance', timeframe: 'month' });
    expect(instance.points.length).toBeGreaterThan(0);
    expect(
      asked()
        .slice(2)
        .every(([, timeframe]) => timeframe === 'month'),
    ).toBe(true);
    expect(asked().length).toBeGreaterThan(2);
  });

  it('combines the nodes of an instance and names the ones without a history', async () => {
    const { usage } = setup();

    await expect(
      usage.getHistory({ instance: HOST, kind: 'instance' }),
    ).resolves.toEqual({
      type: 'instance',
      timeframe: 'hour',
      points: [
        expect.objectContaining({
          time: 1_800_000_000,
          cpu: 0.5,
          cpus: 8,
          memoryTotal: 32 * GIB,
        }),
        expect.objectContaining({ time: 1_800_000_060, cpu: 0.75 }),
      ],
      missingNodes: ['pve2'],
    });

    const noNodes = setup(
      FakeProxmox.create().on('GET', '/cluster/resources', { data: [] }),
    );
    await expect(
      noNodes.usage.getHistory({ instance: HOST, kind: 'instance' }),
    ).resolves.toEqual({ type: 'instance', timeframe: 'hour', points: [] });
  });

  it('treats a missing history as empty and a missing object as not found', async () => {
    const { usage } = setup(
      homelabProxmox()
        .on('GET', '/nodes/pve1/rrddata', { data: null })
        .on('GET', '/nodes/pve1/qemu/100/rrddata', { data: [] }),
    );

    await expect(
      usage.getHistory({ instance: HOST, kind: 'node', node: 'pve1' }),
    ).resolves.toEqual({ type: 'node', timeframe: 'hour', points: [] });
    await expect(
      usage.getHistory({ instance: HOST, kind: 'guest', vmid: 100 }),
    ).resolves.toEqual({ type: 'vm', timeframe: 'hour', points: [] });

    await expect(
      usage.getHistory({ instance: HOST, kind: 'guest', vmid: 555 }),
    ).rejects.toMatchObject({
      name: 'NotFoundError',
      message: expect.stringMatching(/"Homelab".*555/),
    });
    await expect(
      usage.getHistory({ instance: HOST, kind: 'node', node: 'nope' }),
    ).rejects.toMatchObject({
      name: 'NotFoundError',
      message: expect.stringMatching(/"Homelab".*"nope"/),
    });
    await expect(
      usage.getHistory({ instance: 'other:8006', kind: 'instance' }),
    ).rejects.toMatchObject({ name: 'NotFoundError' });
  });

  it('reports a failing instance with the connection named and without secrets', async () => {
    const { usage } = setup(
      FakeProxmox.create().on('GET', '/cluster/resources', {
        status: 401,
        raw: `invalid token value ${SECRET}`,
      }),
    );

    const error = await usage
      .getHistory({ instance: HOST, kind: 'guest', vmid: 100 })
      .catch(e => e);
    expect(error.message).toContain('"Homelab"');
    expect(error.message).not.toContain(SECRET);
  });

  it('adds up the members of a group and names the ones without a history', async () => {
    const { usage, requests } = setup(shopProxmox());

    const history = await usage.getHistory({ kind: 'guests', tags: ['shop'] });
    expect(history).toEqual({
      type: 'guests',
      timeframe: 'hour',
      points: [
        expect.objectContaining({
          time: 1_800_000_000,
          // 0.25 on 4 CPUs and 0.75 on 4 CPUs.
          cpu: 0.5,
          cpus: 8,
          memoryUsed: 2 * GIB,
          memoryTotal: 8 * GIB,
          netIn: 1100,
          netOut: 550,
        }),
        expect.objectContaining({ time: 1_800_000_060, cpu: 0.5, cpus: 4 }),
      ],
      missingGuests: [102],
    });
    expect(requests().map(r => `${r.method} ${r.path}`)).toEqual([
      'GET /cluster/resources',
      'GET /nodes/pve1/qemu/101/rrddata',
      'GET /nodes/pve2/qemu/102/rrddata',
      'GET /nodes/pve1/lxc/201/rrddata',
    ]);

    // The members of a group over a day: each is asked for that day.
    const day = await usage.getHistory(
      { kind: 'guests', tags: ['shop'] },
      { timeframe: 'day' },
    );
    expect(day).toMatchObject({ type: 'guests', timeframe: 'day' });
    expect(
      requests()
        .slice(4)
        .filter(r => r.path.endsWith('/rrddata'))
        .map(r => r.query.get('timeframe')),
    ).toEqual(['day', 'day', 'day']);

    // Named ids that do not exist are not members, so they are not missing.
    expect(
      await usage.getHistory({ kind: 'guests', vmids: [101, 999] }),
    ).toMatchObject({ type: 'guests', points: [{ cpu: 0.25 }, { cpu: 0.5 }] });
    expect(
      await usage.getHistory({ kind: 'guests', tags: ['nothing'] }),
    ).toEqual({ type: 'guests', timeframe: 'hour', points: [] });
  });
});
