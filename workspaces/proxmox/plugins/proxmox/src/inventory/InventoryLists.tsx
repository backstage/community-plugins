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
  Alert,
  Container,
  Flex,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
} from '@backstage/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DetailsError,
  DetailsSkeleton,
  RefreshButton,
  InventoryNotAllowed,
  isNotAllowed,
} from '../components/common';
import { useOwnership } from '../hooks/useOwnership';
import { useProxmoxInventory } from '../hooks/useProxmoxInventory';
import { useProxmoxAccess } from '../hooks/useProxmoxAccess';
import {
  proxmoxCapacityReadPermission,
  proxmoxMaintenanceReadPermission,
  proxmoxReportReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { INVENTORY_VIEWS, InventoryView } from '../routes';
import {
  filterGuests,
  filterNodes,
  filterStorages,
  hasFilters,
} from './filters';
import { InventoryFilterBar } from './InventoryFilterBar';
import {
  GuestsTable,
  InstancesTable,
  NodesTable,
  StoragesTable,
} from './InventoryTables';
import { InventoryCapacity } from '../capacity/InventoryCapacity';
import { InventoryOverview } from '../overview/InventoryOverview';
import { InventoryMaintenance } from '../maintenance/InventoryMaintenance';
import { InventoryReports } from '../reports/InventoryReports';
import { useInventoryFilters } from './useInventoryFilters';
import { useInventoryPaths } from './useInventoryPaths';

const VIEW_LABELS: Record<InventoryView, string> = {
  overview: 'Overview',
  guests: 'Virtual machines and containers',
  nodes: 'Nodes',
  storages: 'Storages',
  instances: 'Instances',
  capacity: 'Capacity',
  maintenance: 'Maintenance',
  reports: 'Reports',
};

const CAPACITY_NEEDS = [proxmoxCapacityReadPermission.name];
const MAINTENANCE_NEEDS = [proxmoxMaintenanceReadPermission.name];
const REPORT_NEEDS = [proxmoxReportReadPermission.name];

/** The views that read what needs a permission of its own. */
function useDeniedViews(): InventoryView[] {
  const capacity = useProxmoxAccess(CAPACITY_NEEDS).denied !== undefined;
  const maintenance = useProxmoxAccess(MAINTENANCE_NEEDS).denied !== undefined;
  const reports = useProxmoxAccess(REPORT_NEEDS).denied !== undefined;
  return [
    ...(capacity ? ['capacity' as const] : []),
    ...(maintenance ? ['maintenance' as const] : []),
    ...(reports ? ['reports' as const] : []),
  ];
}

/**
 * The views of the inventory: the overview, and the lists of guests, nodes,
 * storages and instances.
 */
export function InventoryLists(props: { view: InventoryView }) {
  const { view } = props;
  const navigate = useNavigate();
  const paths = useInventoryPaths();
  const { value, error, loading, refresh } = useProxmoxInventory();
  const deniedViews = useDeniedViews();
  const { filters, setFilter, clearFilters, search } = useInventoryFilters();
  // What the overview reads for itself is read again with the inventory.
  const [refreshToken, setRefreshToken] = useState(0);
  const refreshAll = () => {
    refresh();
    setRefreshToken(token => token + 1);
  };

  const ownership = useOwnership();
  const guests = value ? filterGuests(value.guests, filters, ownership) : [];
  const nodes = value ? filterNodes(value.nodes, filters) : [];
  // An older backend does not list storages.
  const allStorages = value?.storages ?? [];
  const storages = filterStorages(allStorages, filters);
  const counts: Record<InventoryView, [shown: number, total: number]> = {
    overview: [0, 0],
    guests: [guests.length, value?.guests.length ?? 0],
    nodes: [nodes.length, value?.nodes.length ?? 0],
    storages: [storages.length, allStorages.length],
    instances: [0, 0],
    capacity: [0, 0],
    maintenance: [0, 0],
    reports: [0, 0],
  };
  // The other views read for themselves, when they are opened.
  const isList = !['capacity', 'maintenance', 'reports'].includes(view);
  const filtered = hasFilters(filters);
  const failed = value?.instances.filter(instance => instance.error) ?? [];
  // Someone whose permissions cover some guests may see no instance at all.
  const listed = Boolean(
    value && (value.instances.length > 0 || value.limited),
  );

  if (error && isNotAllowed(error)) {
    return (
      <Container>
        <InventoryNotAllowed error={error} />
      </Container>
    );
  }

  return (
    <Container>
      <Tabs
        selectedKey={view}
        // The filters stay when changing between the lists.
        onSelectionChange={key =>
          navigate(paths.view(key as InventoryView, search))
        }
      >
        <Flex justify="between" align="center" gap="4">
          <TabList aria-label="Proxmox inventory">
            {INVENTORY_VIEWS.filter(
              // The open view stays, to say why it shows nothing.
              id => id === view || !deniedViews.includes(id),
            ).map(id => (
              <Tab key={id} id={id}>
                {VIEW_LABELS[id]}
              </Tab>
            ))}
          </TabList>
          {isList && <RefreshButton loading={loading} onRefresh={refreshAll} />}
        </Flex>

        <TabPanel id={view}>
          {view === 'reports' && <InventoryReports paths={paths} />}
          {view === 'capacity' && <InventoryCapacity paths={paths} />}
          {view === 'maintenance' && <InventoryMaintenance paths={paths} />}
          {isList && (
            <Flex direction="column" gap="4">
              {!value && error && (
                <DetailsError
                  title="The Proxmox inventory could not be loaded"
                  error={error}
                  loading={loading}
                  onRetry={refresh}
                />
              )}
              {!value && !error && <DetailsSkeleton rows={8} />}

              {value && error && (
                <Alert
                  status="warning"
                  icon
                  title="The Proxmox inventory could not be refreshed"
                  description={`Showing what was read before. ${error.message}`}
                />
              )}
              {failed.map(instance => (
                <Alert
                  key={instance.instance}
                  status="danger"
                  icon
                  title={`Proxmox instance "${instance.connectionTitle}" could not be read`}
                  description={`Its nodes and guests are missing below. ${instance.error?.message}`}
                />
              ))}
              {value?.catalogError && (
                <Alert
                  status="warning"
                  icon
                  title="Catalog entities are not shown"
                  description={value.catalogError}
                />
              )}

              {value?.limited && (
                <Text color="secondary">
                  Your permissions cover a part of the Proxmox inventory; only
                  that part is listed.
                </Text>
              )}
              {value && !listed && (
                <Alert
                  status="info"
                  icon
                  title="No Proxmox instance is configured"
                  description='Add a connection of type "proxmox" to the "connections" or "proxmox.connections" configuration of the backend to see its nodes, virtual machines and containers here.'
                />
              )}

              {value && listed && (
                <>
                  <InventoryFilterBar
                    view={view}
                    inventory={value}
                    filters={filters}
                    setFilter={setFilter}
                    clearFilters={clearFilters}
                    shown={counts[view][0]}
                    total={counts[view][1]}
                  />
                  {view === 'overview' && (
                    <InventoryOverview
                      inventory={value}
                      paths={paths}
                      refreshToken={refreshToken}
                      ownership={ownership}
                    />
                  )}
                  {view === 'guests' && (
                    <GuestsTable
                      guests={guests}
                      paths={paths}
                      filtered={filtered}
                      onClearFilters={clearFilters}
                    />
                  )}
                  {view === 'nodes' && (
                    <NodesTable
                      nodes={nodes}
                      guests={value.guests}
                      paths={paths}
                      filtered={filtered}
                      onClearFilters={clearFilters}
                    />
                  )}
                  {view === 'storages' && (
                    <StoragesTable
                      storages={storages}
                      paths={paths}
                      filtered={filtered}
                      onClearFilters={clearFilters}
                    />
                  )}
                  {view === 'instances' && (
                    <InstancesTable instances={value.instances} paths={paths} />
                  )}
                </>
              )}
            </Flex>
          )}
        </TabPanel>
      </Tabs>
    </Container>
  );
}
