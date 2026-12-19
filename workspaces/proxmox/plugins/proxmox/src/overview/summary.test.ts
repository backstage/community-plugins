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
import { guestsOfNode, sortNodes, summarize } from './summary';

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
