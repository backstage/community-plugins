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

import { Button, Flex, SearchField, Select, Text } from '@backstage/ui';
import { ProxmoxInventory } from '@backstage-community/plugin-proxmox-common';
import { InventoryView } from '../routes';
import {
  deriveFilterOptions,
  FilterOption,
  hasFilters,
  InventoryFilters,
} from './filters';

type ListFilter = Exclude<keyof InventoryFilters, 'q'>;

/** Which filters each list offers; instances are few and not filtered. */
const FILTERS_OF: Record<InventoryView, ListFilter[]> = {
  overview: [],
  guests: ['instance', 'node', 'type', 'status', 'tag', 'owner'],
  nodes: ['instance', 'status'],
  storages: ['instance', 'node', 'status'],
  instances: [],
  capacity: [],
  maintenance: [],
  reports: [],
};

const LABELS: Record<ListFilter, string> = {
  instance: 'Instance',
  node: 'Node',
  type: 'Type',
  status: 'Status',
  tag: 'Tags',
  owner: 'Owner',
};

/** The statuses a list can be filtered by are those of what it lists. */
const STATUS_OPTIONS: Record<
  InventoryView,
  (options: ReturnType<typeof deriveFilterOptions>) => FilterOption[]
> = {
  overview: () => [],
  guests: options => options.guestStatus,
  nodes: options => options.nodeStatus,
  storages: options => options.storageStatus,
  instances: () => [],
  capacity: () => [],
  maintenance: () => [],
  reports: () => [],
};

const FILTER_WIDTH = { minWidth: 180, flex: '1 1 180px', maxWidth: 260 };

/**
 * The filters above a list of the inventory, and how many of its rows they
 * leave.
 */
export function InventoryFilterBar(props: {
  view: InventoryView;
  inventory: ProxmoxInventory;
  filters: InventoryFilters;
  setFilter: <K extends keyof InventoryFilters>(
    name: K,
    value: InventoryFilters[K],
  ) => void;
  clearFilters: () => void;
  shown: number;
  total: number;
}) {
  const { view, inventory, filters, setFilter, clearFilters } = props;
  const options = deriveFilterOptions(inventory, filters.instance);
  const optionsOf: Record<ListFilter, FilterOption[]> = {
    instance: options.instance,
    node: options.node,
    type: options.type,
    status: STATUS_OPTIONS[view](options),
    tag: options.tag,
    owner: options.owner,
  };
  const noun = view === 'guests' ? 'guests' : view;

  if (view === 'instances' || view === 'overview') {
    return null;
  }

  return (
    <Flex direction="column" gap="2">
      <Flex gap="3" align="end" style={{ flexWrap: 'wrap' }}>
        <div style={FILTER_WIDTH}>
          <SearchField
            aria-label={`Search ${noun}`}
            label="Search"
            placeholder={view === 'guests' ? 'Name or ID' : 'Name'}
            size="small"
            value={filters.q}
            onChange={value => setFilter('q', value)}
          />
        </div>
        {FILTERS_OF[view].map(name => {
          // A value from the URL that the inventory no longer has stays
          // visible, so that it can be removed.
          const known = new Set(optionsOf[name].map(option => option.id));
          const stale = filters[name]
            .filter(value => !known.has(value))
            .map(value => ({ value, label: value }));
          return (
            <div key={name} style={FILTER_WIDTH}>
              <Select
                label={LABELS[name]}
                size="small"
                selectionMode="multiple"
                placeholder="All"
                options={[
                  ...optionsOf[name].map(option => ({
                    value: option.id,
                    label: option.label,
                  })),
                  ...stale,
                ]}
                value={filters[name]}
                onChange={value =>
                  setFilter(name, (value as string[]).map(String))
                }
              />
            </div>
          );
        })}
        {hasFilters(filters) && (
          <Button variant="tertiary" size="small" onPress={clearFilters}>
            Clear filters
          </Button>
        )}
      </Flex>
      <Text color="secondary" variant="body-small">
        {hasFilters(filters)
          ? `${props.shown} of ${props.total} ${noun}`
          : `${props.total} ${noun}`}
      </Text>
    </Flex>
  );
}
