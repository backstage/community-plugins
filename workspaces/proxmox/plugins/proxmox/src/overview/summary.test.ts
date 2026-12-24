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

import { inventory } from '../__fixtures__/inventory';
import { guestsOfNode, sortNodes, summarize, topConsumers } from './summary';

const GIB = 1024 ** 3;

describe('the summary of the inventory', () => {
  it('counts what is up and adds up what is used, templates and unknowns left out', () => {
    const summary = summarize(inventory);

    expect(summary.instances).toEqual({ count: 2, total: 2 });
    expect(summary.nodes).toEqual({ count: 2, total: 3 });
    // The template of the homelab is in neither count.
    expect(summary.vms).toEqual({ count: 1, total: 2 });
    expect(summary.containers).toEqual({ count: 2, total: 3 });
    // 8 of 16 and 1 of 4 CPUs busy; the offline node reports nothing.
    expect(summary.cpu).toEqual({ fraction: 9 / 20, cpus: 20 });
    expect(summary.memory).toEqual({ used: 18 * GIB, total: 72 * GIB });
    // The storage without sizes is left out, the shared one counts once.
    expect(summary.storage!.total).toBe(1132 * GIB);
    expect(summary.storage!.used).toBeCloseTo(933.6 * GIB);

    expect(guestsOfNode(inventory.guests, inventory.nodes[0])).toEqual({
      count: 1,
      total: 2,
    });
    expect(guestsOfNode(inventory.guests, inventory.nodes[1])).toEqual({
      count: 1,
      total: 2,
    });
    expect(sortNodes(inventory.nodes).map(node => node.node)).toEqual([
      'pve2',
      'pve1',
      'office1',
    ]);
  });

  it('ranks the running guests by what they use, not by how full they are', () => {
    const guest = (vmid: number, values: object) =>
      ({
        ...inventory.guests[0],
        vmid,
        status: 'running',
        template: false,
        cpu: undefined,
        memory: undefined,
        ...values,
      } as (typeof inventory.guests)[number]);
    const guests = [
      guest(1, { cpu: 0.9, cpus: 2, memory: { used: GIB, total: 2 * GIB } }),
      guest(2, {
        cpu: 0.5,
        cpus: 16,
        memory: { used: 8 * GIB, total: 64 * GIB },
      }),
      guest(3, { cpu: 0.9, cpus: 2, memory: { used: GIB, total: 2 * GIB } }),
      // Neither a stopped guest nor a template, nor one that reports nothing.
      guest(4, { status: 'stopped', cpu: 1, cpus: 64 }),
      guest(5, { template: true, cpu: 1, cpus: 64 }),
      guest(6, {}),
      guest(7, { cpu: 0, cpus: 4, memory: { used: 0, total: GIB } }),
      ...[8, 9, 10, 11].map(vmid =>
        guest(vmid, { cpu: 0.1, cpus: 1, memory: { used: 1, total: GIB } }),
      ),
    ];

    expect(topConsumers(guests, 'cpu').map(g => g.vmid)).toEqual([
      2, 1, 3, 8, 9,
    ]);
    expect(topConsumers(guests, 'memory').map(g => g.vmid)).toEqual([
      2, 1, 3, 8, 9,
    ]);
    expect(topConsumers(guests, 'memory', 2).map(g => g.vmid)).toEqual([2, 1]);
    expect(topConsumers([guest(4, { status: 'stopped' })], 'cpu')).toEqual([]);
  });

  it('says nothing about what nobody reports, and counts a failed instance', () => {
    const summary = summarize({
      instances: [
        inventory.instances[0],
        { ...inventory.instances[1], error: { message: 'timeout' } as any },
      ],
      nodes: [{ ...inventory.nodes[1], status: 'unknown' }],
      storages: [inventory.storages[1]],
      guests: [],
    });

    expect(summary).toEqual({
      instances: { count: 1, total: 2 },
      nodes: { count: 0, total: 1 },
      vms: { count: 0, total: 0 },
      containers: { count: 0, total: 0 },
      mine: { count: 0, total: 0 },
      cpu: undefined,
      memory: undefined,
      storage: undefined,
    });
    // An older backend does not list storages.
    expect(
      summarize({ ...inventory, storages: undefined as any }).storage,
    ).toBeUndefined();
  });
});
