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
import {
  deriveFilterOptions,
  filterGuests,
  filterNodes,
  hasFilters,
  InventoryFilters,
  NO_FILTERS,
} from './filters';

const HOMELAB = 'pve.example.com:8006';
const OFFICE = 'office.example.com:8006';

const guests = (filters: Partial<InventoryFilters>) =>
  filterGuests(inventory.guests, { ...NO_FILTERS, ...filters }).map(
    guest => `${guest.connectionTitle}/${guest.vmid}`,
  );
const nodes = (filters: Partial<InventoryFilters>) =>
  filterNodes(inventory.nodes, { ...NO_FILTERS, ...filters }).map(
    node => node.node,
  );

describe('inventory filters', () => {
  it('filters guests: different filters narrow, values of one filter widen', () => {
    expect(guests({})).toHaveLength(6);
    expect(hasFilters(NO_FILTERS)).toBe(false);

    // Combining status and tag.
    expect(guests({ status: ['stopped'], tag: ['prod'] })).toEqual([
      'Homelab/101',
    ]);
    // Several tags: at least one of them.
    expect(guests({ tag: ['prod', 'web'] })).toEqual([
      'Homelab/100',
      'Homelab/101',
      'Homelab/202',
      'Office/100',
    ]);
    expect(guests({ instance: [OFFICE] })).toEqual(['Office/100']);
    expect(guests({ instance: [HOMELAB], node: ['pve2'] })).toEqual([
      'Homelab/201',
      'Homelab/202',
    ]);
    expect(guests({ type: ['container'], status: ['running'] })).toEqual([
      'Homelab/202',
      'Office/100',
    ]);
    expect(guests({ type: ['vm', 'container'] })).toHaveLength(6);

    // Text in the name or the id, whatever the case.
    expect(guests({ q: 'WEB' })).toEqual(['Homelab/100', 'Homelab/202']);
    expect(guests({ q: ' 20 ' })).toEqual(['Homelab/201', 'Homelab/202']);
    expect(guests({ q: 'web', status: ['stopped'] })).toEqual([]);
    expect(guests({ tag: ['nope'] })).toEqual([]);

    expect(hasFilters({ ...NO_FILTERS, q: 'web' })).toBe(true);
    expect(hasFilters({ ...NO_FILTERS, tag: ['web'] })).toBe(true);
    expect(hasFilters({ ...NO_FILTERS, q: '  ' })).toBe(false);
    expect(filterGuests([], { ...NO_FILTERS, q: 'x' })).toEqual([]);
  });

  it('filters nodes by instance, status and name', () => {
    expect(nodes({})).toEqual(['pve1', 'pve2', 'office1']);
    expect(nodes({ instance: [HOMELAB] })).toEqual(['pve1', 'pve2']);
    expect(nodes({ status: ['online'] })).toEqual(['pve1', 'office1']);
    expect(nodes({ instance: [HOMELAB], status: ['offline'] })).toEqual([
      'pve2',
    ]);
    expect(nodes({ q: 'OFF' })).toEqual(['office1']);
    // Guest-only filters do not apply to nodes.
    expect(nodes({ tag: ['prod'], type: ['vm'], node: ['pve2'] })).toEqual([
      'pve1',
      'pve2',
      'office1',
    ]);
  });

  it('offers the options the inventory contains', () => {
    expect(deriveFilterOptions(inventory, [])).toEqual({
      instance: [
        { id: HOMELAB, label: 'Homelab (lab)' },
        { id: OFFICE, label: 'Office' },
      ],
      node: [
        { id: 'office1', label: 'office1' },
        { id: 'pve1', label: 'pve1' },
        { id: 'pve2', label: 'pve2' },
      ],
      type: [
        { id: 'vm', label: 'Virtual machine' },
        { id: 'container', label: 'Container' },
      ],
      guestStatus: [
        { id: 'running', label: 'running' },
        { id: 'stopped', label: 'stopped' },
      ],
      nodeStatus: [
        { id: 'offline', label: 'offline' },
        { id: 'online', label: 'online' },
      ],
      tag: ['cache', 'db', 'dev', 'prod', 'web'].map(tag => ({
        id: tag,
        label: tag,
      })),
    });

    // The node filter follows the selected instance.
    expect(deriveFilterOptions(inventory, [OFFICE]).node).toEqual([
      { id: 'office1', label: 'office1' },
    ]);

    expect(
      deriveFilterOptions({ instances: [], nodes: [], guests: [] }, []),
    ).toMatchObject({ instance: [], node: [], guestStatus: [], tag: [] });
  });
});
