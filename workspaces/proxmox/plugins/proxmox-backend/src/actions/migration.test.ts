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
import { completedTask, setupActions } from '../__testUtils__/actionHarness';
import { planDrain } from './migration';

const GIB = 1024 ** 3;
const upid = (node: string, vmid: number) =>
  `UPID:${node}:0001:migrate:${vmid}:root@pam:`;

/** A guest that can be migrated, and says what Proxmox was asked. */
function migratable(
  proxmox: FakeProxmox,
  kind: 'qemu' | 'lxc',
  vmid: number,
  status: string,
) {
  const base = `/nodes/pve1/${kind}/${vmid}`;
  proxmox
    .on('GET', `${base}/status/current`, { data: { status } })
    .on('POST', `${base}/migrate`, { data: upid('pve1', vmid) });
  completedTask(proxmox, 'pve1', upid('pve1', vmid));
  return () =>
    proxmox
      .requestsFor('POST', `${base}/migrate`)
      .map(request => Object.fromEntries(request.body.entries()));
}

describe('proxmox:migrate-vm and proxmox:migrate-container', () => {
  it('migrates a running guest live and a stopped one plainly, unless told otherwise', async () => {
    const proxmox = FakeProxmox.create();
    const runningVm = migratable(proxmox, 'qemu', 101, 'running');
    const stoppedVm = migratable(proxmox, 'qemu', 102, 'stopped');
    const runningCt = migratable(proxmox, 'lxc', 201, 'running');
    const stoppedCt = migratable(proxmox, 'lxc', 202, 'stopped');
    const { invoke } = setupActions({ proxmox });
    const to = { node: 'pve1', target: 'pve2' };

    const { output } = await invoke('migrate-vm', { ...to, vmid: 101 });
    expect(output).toEqual({
      connectionTitle: expect.any(String),
      node: 'pve1',
      vmid: 101,
      target: 'pve2',
      taskId: upid('pve1', 101),
      exitStatus: 'OK',
    });
    await invoke('migrate-vm', { ...to, vmid: 102, withLocalDisks: true });
    await invoke('migrate-vm', { ...to, vmid: 101, online: false });
    await invoke('migrate-container', { ...to, vmid: 201 });
    await invoke('migrate-container', { ...to, vmid: 202 });

    expect(runningVm()).toEqual([
      { target: 'pve2', online: '1' },
      { target: 'pve2', online: '0' },
    ]);
    expect(stoppedVm()).toEqual([
      { target: 'pve2', online: '0', 'with-local-disks': '1' },
    ]);
    // A running container can only move by being restarted.
    expect(runningCt()).toEqual([{ target: 'pve2', restart: '1' }]);
    expect(stoppedCt()).toEqual([{ target: 'pve2', restart: '0' }]);
    // The status is not asked when the caller says how to migrate.
    expect(
      proxmox.requestsFor('GET', '/nodes/pve1/qemu/101/status/current'),
    ).toHaveLength(1);
  });

  it('refuses the node the guest is on, and reports a migration that fails', async () => {
    const proxmox = FakeProxmox.create()
      .on('GET', '/nodes/pve1/qemu/101/status/current', {
        data: { status: 'running' },
      })
      .on('POST', '/nodes/pve1/qemu/101/migrate', {
        status: 500,
        raw: "can't migrate VM which uses local devices: hostpci0",
      });
    const { invoke } = setupActions({ proxmox });

    await expect(
      invoke('migrate-vm', { node: 'pve1', vmid: 101, target: 'pve1' }),
    ).rejects.toThrow('the target "pve1" is the node the guest is on');
    await expect(
      invoke('migrate-container', { node: 'pve1', vmid: 201, target: 'pve1' }),
    ).rejects.toThrow('the target "pve1" is the node the guest is on');
    expect(proxmox.requests).toEqual([]);

    await expect(
      invoke('migrate-vm', { node: 'pve1', vmid: 101, target: 'pve2' }),
    ).rejects.toThrow(/uses local devices: hostpci0/);
  });
});

describe('proxmox:drain-node', () => {
  const node = (name: string, freeGib: number, status = 'online') => ({
    type: 'node',
    node: name,
    status,
    mem: (64 - freeGib) * GIB,
    maxmem: 64 * GIB,
  });
  const guest = (
    type: string,
    vmid: number,
    status: string,
    memoryGib: number,
    more?: object,
  ) => ({
    type,
    vmid,
    name: `guest-${vmid}`,
    node: 'pve1',
    status,
    maxmem: memoryGib * GIB,
    ...more,
  });

  function cluster(resources: object[]) {
    const proxmox = FakeProxmox.create().on('GET', '/cluster/resources', {
      data: resources,
    });
    const asked: Record<number, () => Array<Record<string, string>>> = {};
    for (const [kind, vmid] of [
      ['qemu', 101],
      ['qemu', 102],
      ['lxc', 201],
      ['qemu', 103],
    ] as const) {
      asked[vmid] = migratable(proxmox, kind, vmid, 'running');
    }
    return { proxmox, asked };
  }

  const RESOURCES = [
    node('pve1', 4),
    node('pve2', 20),
    node('pve3', 30),
    node('pve4', 60, 'offline'),
    guest('qemu', 101, 'running', 16),
    guest('qemu', 102, 'running', 8),
    guest('lxc', 201, 'running', 4),
    guest('qemu', 103, 'stopped', 8),
    guest('qemu', 900, 'stopped', 8, { template: 1 }),
    // On another node: stays where it is.
    { ...guest('qemu', 301, 'running', 8), node: 'pve3' },
  ];

  it('moves every running guest to the node with the most free memory, one after the other', async () => {
    const { proxmox, asked } = cluster(RESOURCES);
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('drain-node', { node: 'pve1' });

    // 16 GiB to pve3 (30 free, then 14), 8 GiB to pve2 (20, then 12),
    // 4 GiB to pve3 again (14 against 12).
    expect(output).toEqual({
      connectionTitle: expect.any(String),
      node: 'pve1',
      guests: [
        {
          type: 'vm',
          vmid: 101,
          name: 'guest-101',
          target: 'pve3',
          taskId: upid('pve1', 101),
        },
        {
          type: 'vm',
          vmid: 102,
          name: 'guest-102',
          target: 'pve2',
          taskId: upid('pve1', 102),
        },
        {
          type: 'container',
          vmid: 201,
          name: 'guest-201',
          target: 'pve3',
          taskId: upid('pve1', 201),
        },
      ],
    });
    expect(asked[101]()).toEqual([{ target: 'pve3', online: '1' }]);
    expect(asked[201]()).toEqual([{ target: 'pve3', restart: '1' }]);
    // The stopped guest stays, and each move is awaited before the next.
    expect(asked[103]()).toEqual([]);
    const order = proxmox.requests
      .filter(
        request =>
          request.method === 'POST' || request.path.includes('/tasks/'),
      )
      .map(request =>
        request.method === 'POST'
          ? `migrate ${request.path.split('/')[4]}`
          : `wait ${decodeURIComponent(request.path).split(':')[4]}`,
      );
    expect([...new Set(order)]).toEqual([
      'migrate 101',
      'wait 101',
      'migrate 102',
      'wait 102',
      'migrate 201',
      'wait 201',
    ]);
  });

  it('moves everything to a given node, stopped guests on request, with local disks', async () => {
    const { proxmox, asked } = cluster(RESOURCES);
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('drain-node', {
      node: 'pve1',
      target: 'pve2',
      includeStopped: true,
      withLocalDisks: true,
    });

    expect(
      (
        output as { guests: Array<{ vmid: number; target: string }> }
      ).guests.map(moved => [moved.vmid, moved.target]),
    ).toEqual([
      [101, 'pve2'],
      [102, 'pve2'],
      [103, 'pve2'],
      [201, 'pve2'],
    ]);
    // The stopped one is moved offline; its status is known from the list.
    expect(asked[103]()).toEqual([
      { target: 'pve2', online: '0', 'with-local-disks': '1' },
    ]);
    expect(
      proxmox.requests.filter(request =>
        request.path.endsWith('/status/current'),
      ),
    ).toEqual([]);
  });

  it('moves what it can, and fails naming what stayed', async () => {
    const { proxmox } = cluster(RESOURCES);
    proxmox.on('POST', '/nodes/pve1/qemu/102/migrate', {
      status: 500,
      raw: "can't migrate VM which uses local devices: hostpci0",
    });
    const { invoke } = setupActions({ proxmox });

    await expect(invoke('drain-node', { node: 'pve1' })).rejects.toThrow(
      /Proxmox node pve1 is not empty: 2 of 3 guests were moved\. Still there: VM 102 \(.*uses local devices: hostpci0.*\)/,
    );
    expect(
      proxmox.requestsFor('POST', '/nodes/pve1/lxc/201/migrate'),
    ).toHaveLength(1);
  });

  it('does nothing on an empty node, and refuses when there is nowhere to go', async () => {
    const empty = cluster([node('pve1', 4), node('pve2', 20)]);
    const { output } = await setupActions({ proxmox: empty.proxmox }).invoke(
      'drain-node',
      { node: 'pve1' },
    );
    expect(output).toMatchObject({ node: 'pve1', guests: [] });

    const alone = cluster([
      node('pve1', 4),
      node('pve2', 20, 'offline'),
      guest('qemu', 101, 'running', 16),
    ]);
    const { invoke } = setupActions({ proxmox: alone.proxmox });
    await expect(invoke('drain-node', { node: 'pve1' })).rejects.toThrow(
      'no other node of',
    );
    await expect(
      invoke('drain-node', { node: 'pve1', target: 'pve2' }),
    ).rejects.toThrow('the target "pve2" is not another node that is online');
    await expect(
      invoke('drain-node', { node: 'pve1', target: 'pve1' }),
    ).rejects.toThrow('the target "pve1" is not another node that is online');
    await expect(invoke('drain-node', { node: 'pve9' })).rejects.toThrow(
      'there is no node "pve9"',
    );
    expect(
      alone.proxmox.requests.filter(request => request.method === 'POST'),
    ).toEqual([]);
  });

  it('announces the drain before the first guest moves, and moves them whatever comes of it', async () => {
    const { proxmox } = cluster(RESOURCES);
    const moved = () =>
      proxmox.requests.filter(request => request.method === 'POST').length;
    const events: Array<{ event: object; movedBefore: number }> = [];
    const { invoke } = setupActions({
      proxmox,
      onDrain: async event => {
        events.push({ event, movedBefore: moved() });
      },
    });

    await invoke('drain-node', { node: 'pve1' });

    // The guests that move: not the stopped one, not the template, not the
    // one on another node.
    expect(events).toEqual([
      {
        event: {
          instance: 'localhost:8006',
          connectionTitle: 'Dev Proxmox',
          node: 'pve1',
          guests: [
            { vmid: 101, name: 'guest-101' },
            { vmid: 102, name: 'guest-102' },
            { vmid: 201, name: 'guest-201' },
          ],
        },
        movedBefore: 0,
      },
    ]);
    expect(moved()).toBe(3);

    // Nobody to tell is no reason to keep a node from being emptied.
    const deaf = cluster(RESOURCES);
    const { output } = await setupActions({
      proxmox: deaf.proxmox,
      onDrain: async () => {
        throw new Error('the catalog is down');
      },
    }).invoke('drain-node', { node: 'pve1' });
    expect(output).toMatchObject({ guests: { length: 3 } });

    // An empty node is not announced.
    const onDrain = jest.fn(async () => {});
    const empty = cluster([node('pve1', 4), node('pve2', 20)]);
    await setupActions({ proxmox: empty.proxmox, onDrain }).invoke(
      'drain-node',
      { node: 'pve1' },
    );
    expect(onDrain).not.toHaveBeenCalled();
  });

  it('plans by free memory, the biggest guests first', () => {
    expect(
      Object.fromEntries(
        planDrain(
          [
            { vmid: 1, memory: 2 },
            { vmid: 2, memory: 10 },
            { vmid: 3, memory: 2 },
          ],
          [
            { node: 'a', free: 12 },
            { node: 'b', free: 6 },
          ],
        ),
      ),
    ).toEqual({ 2: 'a', 1: 'b', 3: 'b' });
    // Equally free nodes are taken by name, so that the plan is stable.
    expect(
      planDrain(
        [{ vmid: 1, memory: 1 }],
        [
          { node: 'b', free: 5 },
          { node: 'a', free: 5 },
        ],
      ).get(1),
    ).toBe('a');
  });
});
