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
  Button,
  Cell,
  CellText,
  ColumnConfig,
  Flex,
  Table,
  TableItem,
  Text,
  useTable,
} from '@backstage/ui';
import {
  ProxmoxInventoryGuest,
  ProxmoxInventoryInstance,
  ProxmoxInventoryNode,
  ProxmoxInventoryStorage,
} from '@backstage-community/plugin-proxmox-common';
import { StatusDot } from '../components/common';
import { formatGuestCounts } from '../components/NodeDetails';
import { formatBytes, formatDuration } from '../format';
import { AmountUsage, CpuUsage } from '../usage/UsageBar';
import { InventoryPaths } from '../routes';
import { EntityLinks } from './EntityLinks';

/** Rows of a page of a list. */
export const PAGE_SIZE = 20;

type SortValue = string | number | undefined;

/** A column that knows the value its rows are sorted by. */
export type Column<T extends TableItem> = ColumnConfig<T> & {
  sortValue?: (item: T) => SortValue;
};

/** Sorts by a column; rows without a value come last in either direction. */
export function sortRows<T>(
  rows: T[],
  sortValue: (item: T) => SortValue,
  direction: 'ascending' | 'descending',
): T[] {
  const sign = direction === 'descending' ? -1 : 1;
  return [...rows].sort((a, b) => {
    const left = sortValue(a);
    const right = sortValue(b);
    if (left === undefined || right === undefined) {
      if (left === right) return 0;
      return left === undefined ? 1 : -1;
    }
    if (typeof left === 'number' && typeof right === 'number') {
      return sign * (left - right);
    }
    return (
      sign *
      String(left).localeCompare(String(right), 'en', {
        numeric: true,
        sensitivity: 'base',
      })
    );
  });
}

export function InventoryTable<T extends TableItem>(props: {
  label: string;
  rows: T[];
  columns: Column<T>[];
  initialSort: string;
  empty: string;
  onClearFilters?: () => void;
}) {
  const { columns } = props;
  const { tableProps } = useTable<T>({
    mode: 'complete',
    data: props.rows,
    paginationOptions: { pageSize: PAGE_SIZE, showPageSizeOptions: false },
    initialSort: { column: props.initialSort, direction: 'ascending' },
    sortFn: (rows, sort) => {
      const column = columns.find(candidate => candidate.id === sort.column);
      return column?.sortValue
        ? sortRows(rows, column.sortValue, sort.direction)
        : rows;
    },
  });

  return (
    <Table
      aria-label={props.label}
      {...tableProps}
      columnConfig={columns.map(({ sortValue, ...column }) => ({
        ...column,
        isSortable: Boolean(sortValue),
      }))}
      emptyState={
        <Flex direction="column" gap="2" align="start">
          <Text color="secondary">{props.empty}</Text>
          {props.onClearFilters && (
            <Button
              variant="secondary"
              size="small"
              onPress={props.onClearFilters}
            >
              Clear filters
            </Button>
          )}
        </Flex>
      }
    />
  );
}

const instanceLabel = (item: { connectionTitle: string }) =>
  item.connectionTitle;

/** Guests without a backup job first, those whose coverage is unknown last. */
const BACKUP_JOB_ORDER: Record<string, number> = {
  false: 0,
  true: 1,
  undefined: 2,
};

/** All virtual machines and containers that pass the filters. */
export function GuestsTable(props: {
  guests: ProxmoxInventoryGuest[];
  paths: InventoryPaths;
  filtered: boolean;
  onClearFilters: () => void;
}) {
  const { paths } = props;
  const rows = props.guests.map(guest => ({
    ...guest,
    id: `${guest.instance}/${guest.vmid}`,
  }));
  type Row = (typeof rows)[number];

  const columns: Column<Row>[] = [
    {
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      sortValue: guest => guest.name ?? '',
      cell: guest => (
        <CellText
          title={guest.name ?? String(guest.vmid)}
          description={guest.template ? 'template' : undefined}
          href={paths.guest(guest.instance, guest.vmid)}
        />
      ),
    },
    {
      id: 'vmid',
      label: 'ID',
      sortValue: guest => guest.vmid,
      cell: guest => <CellText title={String(guest.vmid)} />,
    },
    {
      id: 'type',
      label: 'Type',
      sortValue: guest => guest.type,
      cell: guest => (
        <CellText
          title={guest.type === 'container' ? 'Container' : 'Virtual machine'}
        />
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortValue: guest => guest.status,
      cell: guest => (
        <Cell>
          <StatusDot status={guest.status} />
        </Cell>
      ),
    },
    {
      id: 'instance',
      label: 'Instance',
      sortValue: instanceLabel,
      cell: guest => (
        <CellText
          title={guest.connectionTitle}
          href={paths.instance(guest.instance)}
        />
      ),
    },
    {
      id: 'node',
      label: 'Node',
      sortValue: guest => guest.node,
      cell: guest => (
        <CellText
          title={guest.node}
          href={paths.node(guest.instance, guest.node)}
        />
      ),
    },
    {
      id: 'tags',
      label: 'Tags',
      cell: guest => <CellText title={guest.tags.join(', ') || '—'} />,
    },
    {
      id: 'cpu',
      label: 'CPU',
      sortValue: guest => guest.cpu,
      cell: guest => (
        <Cell>
          <CpuUsage
            compact
            cpu={guest.cpu}
            cpus={guest.cpus}
            active={guest.status === 'running'}
          />
        </Cell>
      ),
    },
    {
      id: 'memory',
      label: 'Memory',
      sortValue: guest => guest.memory?.used,
      cell: guest => (
        <Cell>
          <AmountUsage
            compact
            usage={guest.memory}
            label="Memory"
            active={guest.status === 'running'}
          />
        </Cell>
      ),
    },
    {
      id: 'disk',
      label: 'Disk',
      sortValue: guest => guest.disk?.used,
      cell: guest => (
        <Cell>
          <AmountUsage compact usage={guest.disk} label="Disk" />
        </Cell>
      ),
    },
    {
      id: 'backupJob',
      label: 'Backup job',
      sortValue: guest => BACKUP_JOB_ORDER[String(guest.backupJob)],
      cell: guest =>
        guest.backupJob === false ? (
          <Cell>
            <Text variant="body-medium" color="warning" weight="bold">
              none
            </Text>
          </Cell>
        ) : (
          <CellText title={guest.backupJob ? 'yes' : '—'} />
        ),
    },
    {
      id: 'catalog',
      label: 'Catalog',
      cell: guest => (
        <Cell>
          <EntityLinks entityRefs={guest.entityRefs} />
        </Cell>
      ),
    },
  ];

  return (
    <InventoryTable
      label="Virtual machines and containers"
      rows={rows}
      columns={columns}
      initialSort="name"
      empty={
        props.filtered
          ? 'No virtual machine or container matches the filters.'
          : 'The Proxmox instances contain no virtual machines or containers.'
      }
      onClearFilters={props.filtered ? props.onClearFilters : undefined}
    />
  );
}

/** All storages that pass the filters, with how full they are. */
export function StoragesTable(props: {
  storages: ProxmoxInventoryStorage[];
  paths: InventoryPaths;
  filtered: boolean;
  onClearFilters: () => void;
}) {
  const { paths } = props;
  const rows = props.storages.map(storage => ({
    ...storage,
    id: `${storage.instance}/${storage.shared ? '' : storage.nodes[0]}/${
      storage.storage
    }`,
  }));
  type Row = (typeof rows)[number];

  const columns: Column<Row>[] = [
    {
      id: 'storage',
      label: 'Storage',
      isRowHeader: true,
      sortValue: storage => storage.storage,
      cell: storage => (
        <CellText
          title={storage.storage}
          description={storage.shared ? 'shared' : undefined}
        />
      ),
    },
    {
      id: 'type',
      label: 'Type',
      sortValue: storage => storage.type,
      cell: storage => <CellText title={storage.type ?? '—'} />,
    },
    {
      id: 'content',
      label: 'Content',
      // Wraps: a directory storage holds six kinds of content.
      cell: storage => (
        <Cell>
          <Text variant="body-medium">{storage.content.join(', ') || '—'}</Text>
        </Cell>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortValue: storage => storage.status,
      cell: storage => (
        <Cell>
          <StatusDot status={storage.status} />
        </Cell>
      ),
    },
    {
      id: 'instance',
      label: 'Instance',
      sortValue: instanceLabel,
      cell: storage => (
        <CellText
          title={storage.connectionTitle}
          href={paths.instance(storage.instance)}
        />
      ),
    },
    {
      id: 'nodes',
      label: 'Nodes',
      sortValue: storage => storage.nodes.join(', '),
      cell: storage => (
        <CellText
          title={storage.nodes.join(', ')}
          // A shared storage belongs to no single node.
          href={
            storage.nodes.length === 1
              ? paths.node(storage.instance, storage.nodes[0])
              : undefined
          }
        />
      ),
    },
    {
      id: 'usage',
      label: 'Usage',
      // By how full it is, not by how much it holds.
      sortValue: storage =>
        storage.usage && storage.usage.total > 0
          ? storage.usage.used / storage.usage.total
          : undefined,
      cell: storage => (
        <Cell>
          <AmountUsage compact usage={storage.usage} label="Storage" />
        </Cell>
      ),
    },
    {
      id: 'size',
      label: 'Used',
      sortValue: storage => storage.usage?.used,
      cell: storage => (
        <CellText
          title={storage.usage ? formatBytes(storage.usage.used) : '—'}
          description={
            storage.usage ? `of ${formatBytes(storage.usage.total)}` : undefined
          }
        />
      ),
    },
  ];

  return (
    <InventoryTable
      label="Storages"
      rows={rows}
      columns={columns}
      initialSort="storage"
      empty={
        props.filtered
          ? 'No storage matches the filters.'
          : 'The Proxmox instances report no storages.'
      }
      onClearFilters={props.filtered ? props.onClearFilters : undefined}
    />
  );
}

/** All nodes that pass the filters. */
export function NodesTable(props: {
  nodes: ProxmoxInventoryNode[];
  guests: ProxmoxInventoryGuest[];
  paths: InventoryPaths;
  filtered: boolean;
  onClearFilters: () => void;
}) {
  const { paths } = props;
  const rows = props.nodes.map(node => {
    const guests = props.guests.filter(
      guest => guest.instance === node.instance && guest.node === node.node,
    );
    const containerCount = guests.filter(
      guest => guest.type === 'container',
    ).length;
    return {
      ...node,
      id: `${node.instance}/${node.node}`,
      guestCount: guests.length,
      vmCount: guests.length - containerCount,
      containerCount,
    };
  });
  type Row = (typeof rows)[number];

  const columns: Column<Row>[] = [
    {
      id: 'node',
      label: 'Node',
      isRowHeader: true,
      sortValue: node => node.node,
      cell: node => (
        <CellText
          title={node.node}
          href={paths.node(node.instance, node.node)}
        />
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortValue: node => node.status,
      cell: node => (
        <Cell>
          <StatusDot status={node.status} />
        </Cell>
      ),
    },
    {
      id: 'instance',
      label: 'Instance',
      sortValue: instanceLabel,
      cell: node => (
        <CellText
          title={node.connectionTitle}
          href={paths.instance(node.instance)}
        />
      ),
    },
    {
      id: 'guests',
      label: 'Guests',
      sortValue: node => node.guestCount,
      cell: node => (
        <CellText
          title={formatGuestCounts(node.vmCount, node.containerCount)}
        />
      ),
    },
    {
      id: 'cpu',
      label: 'CPU',
      sortValue: node => node.cpu,
      cell: node => (
        <Cell>
          <CpuUsage compact cpu={node.cpu} cpus={node.cpus} />
        </Cell>
      ),
    },
    {
      id: 'memory',
      label: 'Memory',
      sortValue: node => node.memory?.used,
      cell: node => (
        <Cell>
          <AmountUsage compact usage={node.memory} label="Memory" />
        </Cell>
      ),
    },
    {
      id: 'disk',
      label: 'Root filesystem',
      sortValue: node => node.disk?.used,
      cell: node => (
        <Cell>
          <AmountUsage compact usage={node.disk} label="Root filesystem" />
        </Cell>
      ),
    },
    {
      id: 'uptime',
      label: 'Uptime',
      sortValue: node => node.uptime,
      cell: node => <CellText title={formatDuration(node.uptime)} />,
    },
    {
      id: 'catalog',
      label: 'Catalog',
      cell: node => (
        <Cell>
          <EntityLinks entityRefs={node.entityRefs} />
        </Cell>
      ),
    },
  ];

  return (
    <InventoryTable
      label="Nodes"
      rows={rows}
      columns={columns}
      initialSort="node"
      empty={
        props.filtered
          ? 'No node matches the filters.'
          : 'The Proxmox instances contain no nodes.'
      }
      onClearFilters={props.filtered ? props.onClearFilters : undefined}
    />
  );
}

/** All configured instances, including those that could not be read. */
export function InstancesTable(props: {
  instances: ProxmoxInventoryInstance[];
  paths: InventoryPaths;
}) {
  const { paths } = props;
  const rows = props.instances.map(instance => ({
    ...instance,
    id: instance.instance,
  }));
  type Row = (typeof rows)[number];
  const unless = (instance: Row, text: string) => (instance.error ? '—' : text);

  const columns: Column<Row>[] = [
    {
      id: 'instance',
      label: 'Instance',
      isRowHeader: true,
      sortValue: instanceLabel,
      cell: instance => (
        <CellText
          title={instance.connectionTitle}
          description={instance.instance}
          href={paths.instance(instance.instance)}
        />
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortValue: instance => (instance.error ? 'unavailable' : 'available'),
      cell: instance => (
        <Cell>
          <StatusDot status={instance.error ? 'unavailable' : 'available'} />
        </Cell>
      ),
    },
    {
      id: 'cluster',
      label: 'Cluster',
      sortValue: instance => instance.clusterName,
      cell: instance => <CellText title={instance.clusterName ?? '—'} />,
    },
    {
      id: 'version',
      label: 'Version',
      sortValue: instance => instance.version,
      cell: instance => <CellText title={instance.version ?? '—'} />,
    },
    {
      id: 'nodes',
      label: 'Nodes',
      sortValue: instance => instance.nodeCount,
      cell: instance => (
        <CellText
          title={unless(
            instance,
            `${instance.onlineNodeCount} of ${instance.nodeCount} online`,
          )}
        />
      ),
    },
    {
      id: 'guests',
      label: 'Guests',
      sortValue: instance => instance.vmCount + instance.containerCount,
      cell: instance => (
        <CellText
          title={unless(
            instance,
            formatGuestCounts(instance.vmCount, instance.containerCount),
          )}
        />
      ),
    },
    {
      id: 'cpu',
      label: 'CPU',
      sortValue: instance => instance.cpu,
      cell: instance => (
        <Cell>
          <CpuUsage compact cpu={instance.cpu} cpus={instance.cpus} />
        </Cell>
      ),
    },
    {
      id: 'memory',
      label: 'Memory',
      sortValue: instance => instance.memory?.used,
      cell: instance => (
        <Cell>
          <AmountUsage compact usage={instance.memory} label="Memory" />
        </Cell>
      ),
    },
    {
      id: 'storage',
      label: 'Storage',
      sortValue: instance => instance.storage?.used,
      cell: instance => (
        <Cell>
          <AmountUsage compact usage={instance.storage} label="Storage" />
        </Cell>
      ),
    },
    {
      id: 'catalog',
      label: 'Catalog',
      cell: instance => (
        <Cell>
          <EntityLinks entityRefs={instance.entityRefs} />
        </Cell>
      ),
    },
  ];

  return (
    <InventoryTable
      label="Proxmox instances"
      rows={rows}
      columns={columns}
      initialSort="instance"
      empty="No Proxmox instance is configured."
    />
  );
}
