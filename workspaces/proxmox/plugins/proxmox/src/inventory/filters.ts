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
  ProxmoxInventory,
  ProxmoxInventoryGuest,
  ProxmoxInventoryNode,
  ProxmoxInventoryStorage,
} from '@backstage-community/plugin-proxmox-common';

/**
 * The filters of the inventory lists. Several values of one filter widen the
 * selection, different filters narrow it.
 */
export type InventoryFilters = {
  /** Hosts of the selected instances. */
  instance: string[];
  /** Names of the selected nodes. */
  node: string[];
  /** `vm` and/or `container`. */
  type: string[];
  status: string[];
  tag: string[];
  /** Entity references of owners, or `mine` for those of the user. */
  owner: string[];
  /** Text to find in the name or the id. */
  q: string;
};

/** The names of the filters that hold a list of values. */
export const LIST_FILTERS = [
  'instance',
  'node',
  'type',
  'status',
  'tag',
  'owner',
] as const;

/** The value of the owner filter that stands for the signed-in user. */
export const OWNER_MINE = 'mine';

export const NO_FILTERS: InventoryFilters = {
  instance: [],
  node: [],
  type: [],
  status: [],
  tag: [],
  owner: [],
  q: '',
};

/** An option of a filter. */
export type FilterOption = { id: string; label: string };

/** Whether any filter is set. */
export function hasFilters(filters: InventoryFilters): boolean {
  return (
    filters.q.trim() !== '' ||
    LIST_FILTERS.some(name => filters[name].length > 0)
  );
}

const matches = (selected: string[], value: string) =>
  selected.length === 0 || selected.includes(value);

const contains = (text: string | number | undefined, search: string) =>
  String(text ?? '')
    .toLocaleLowerCase('en-US')
    .includes(search);

/**
 * Whether one of the selected owners owns the guest. `mine` stands for what
 * the signed-in user owns things as: themselves and their groups.
 */
export function isOwnedBy(
  guest: Pick<ProxmoxInventoryGuest, 'ownerRefs'>,
  selected: string[],
  ownership: string[],
): boolean {
  const wanted = selected.flatMap(owner =>
    owner === OWNER_MINE ? ownership : [owner],
  );
  // An older backend does not say who owns a guest.
  return (guest.ownerRefs ?? []).some(owner => wanted.includes(owner));
}

/**
 * The guests that pass all filters. `ownership` is what the signed-in user
 * owns things as, for the owner filter.
 */
export function filterGuests(
  guests: ProxmoxInventoryGuest[],
  filters: InventoryFilters,
  ownership: string[] = [],
): ProxmoxInventoryGuest[] {
  const search = filters.q.trim().toLocaleLowerCase('en-US');
  return guests.filter(
    guest =>
      matches(filters.instance, guest.instance) &&
      matches(filters.node, guest.node) &&
      matches(filters.type, guest.type) &&
      matches(filters.status, guest.status) &&
      (filters.tag.length === 0 ||
        filters.tag.some(tag => guest.tags.includes(tag))) &&
      (filters.owner.length === 0 ||
        isOwnedBy(guest, filters.owner, ownership)) &&
      (search === '' ||
        contains(guest.name, search) ||
        contains(guest.vmid, search)),
  );
}

/** The nodes that pass the instance, status and text filters. */
export function filterNodes(
  nodes: ProxmoxInventoryNode[],
  filters: InventoryFilters,
): ProxmoxInventoryNode[] {
  const search = filters.q.trim().toLocaleLowerCase('en-US');
  return nodes.filter(
    node =>
      matches(filters.instance, node.instance) &&
      matches(filters.status, node.status) &&
      (search === '' || contains(node.node, search)),
  );
}

/**
 * The storages that pass the instance, node, status and text filters. A
 * shared storage passes the node filter with any of its nodes.
 */
export function filterStorages(
  storages: ProxmoxInventoryStorage[],
  filters: InventoryFilters,
): ProxmoxInventoryStorage[] {
  const search = filters.q.trim().toLocaleLowerCase('en-US');
  return storages.filter(
    storage =>
      matches(filters.instance, storage.instance) &&
      (filters.node.length === 0 ||
        storage.nodes.some(node => filters.node.includes(node))) &&
      matches(filters.status, storage.status) &&
      (search === '' || contains(storage.storage, search)),
  );
}

const sorted = (values: Iterable<string>): FilterOption[] =>
  [...new Set(values)]
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map(value => ({ id: value, label: value }));

/** The options every filter offers, taken from what the inventory contains. */
export function deriveFilterOptions(
  inventory: ProxmoxInventory,
  selectedInstances: string[],
): {
  instance: FilterOption[];
  node: FilterOption[];
  type: FilterOption[];
  guestStatus: FilterOption[];
  nodeStatus: FilterOption[];
  storageStatus: FilterOption[];
  tag: FilterOption[];
  owner: FilterOption[];
} {
  return {
    instance: inventory.instances.map(instance => ({
      id: instance.instance,
      // The cluster name is how operators know their instances.
      label: instance.clusterName
        ? `${instance.connectionTitle} (${instance.clusterName})`
        : instance.connectionTitle,
    })),
    // Only the nodes of the selected instances, when some are selected.
    node: sorted(
      inventory.nodes
        .filter(node => matches(selectedInstances, node.instance))
        .map(node => node.node),
    ),
    type: [
      { id: 'vm', label: 'Virtual machine' },
      { id: 'container', label: 'Container' },
    ],
    guestStatus: sorted(inventory.guests.map(guest => guest.status)),
    nodeStatus: sorted(inventory.nodes.map(node => node.status)),
    // An older backend does not list storages.
    storageStatus: sorted(
      (inventory.storages ?? []).map(storage => storage.status),
    ),
    tag: sorted(inventory.guests.flatMap(guest => guest.tags)),
    owner: [
      { id: OWNER_MINE, label: 'My teams and me' },
      ...sorted(inventory.guests.flatMap(guest => guest.ownerRefs ?? [])).map(
        option => ({
          id: option.id,
          // As the catalog shows references: without the default namespace.
          label: option.id.replace(':default/', ':'),
        }),
      ),
    ],
  };
}
