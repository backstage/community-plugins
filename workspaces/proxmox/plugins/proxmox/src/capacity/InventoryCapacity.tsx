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

import { Alert, Button, Cell, CellText, Flex, Text } from '@backstage/ui';
import {
  ProxmoxCapacityFigures,
  ProxmoxCapacityStorage,
} from '@backstage-community/plugin-proxmox-common';
import {
  DetailsError,
  DetailsSkeleton,
  InventoryNotAllowed,
  isNotAllowed,
  StatusDot,
} from '../components/common';
import { formatBytes, formatDateTime, formatPercent } from '../format';
import { useProxmoxCapacity } from '../hooks/useProxmoxCapacity';
import { Column, InventoryTable } from '../inventory/InventoryTables';
import { InventoryPaths } from '../routes';

const DAY_SECONDS = 24 * 60 * 60;
/** A storage that is full sooner than this is marked. */
const SOON_DAYS = 30;

type FiguresRow = ProxmoxCapacityFigures & {
  id: string;
  title: string;
  description?: string;
  href: string;
  status?: string;
};
type StorageRow = ProxmoxCapacityStorage & { id: string };

/** How many CPUs are assigned for each one there is: `1.5 : 1`. */
export function formatRatio(assigned: number, available: number | undefined) {
  return available ? `${Number((assigned / available).toFixed(1))} : 1` : '—';
}

/** The memory that is not promised to a running guest; never negative. */
export function freeToAssign(figures: ProxmoxCapacityFigures) {
  return figures.memory
    ? Math.max(0, figures.memory.total - figures.assignedMemory)
    : undefined;
}

const memoryShare = (row: ProxmoxCapacityFigures) =>
  row.memory?.total ? row.assignedMemory / row.memory.total : undefined;

/** How long until a moment, in whole days: `today`, `in 12 days`. */
function formatDaysUntil(time: number, now: number): string {
  const days = Math.floor((time - now) / DAY_SECONDS);
  if (days <= 0) {
    return 'today';
  }
  if (days > 730) {
    return `in ${Math.floor(days / 365)} years`;
  }
  return days === 1 ? 'in 1 day' : `in ${days} days`;
}

function formatGrowth(bytesPerDay: number | undefined): string {
  if (bytesPerDay === undefined) {
    return '—';
  }
  // Less than a mebibyte a day is the noise of a storage that is in use.
  if (Math.abs(bytesPerDay) < 1024 ** 2) {
    return 'not growing';
  }
  return `${bytesPerDay > 0 ? '+' : '−'}${formatBytes(Math.abs(bytesPerDay))}`;
}

function figuresColumns(
  first: string,
  withStatus: boolean,
): Column<FiguresRow>[] {
  return [
    {
      id: 'name',
      label: first,
      isRowHeader: true,
      sortValue: row => row.title,
      cell: row => (
        <CellText
          title={row.title}
          description={row.description}
          href={row.href}
        />
      ),
    },
    ...(withStatus
      ? [
          {
            id: 'status',
            label: 'Status',
            sortValue: (row: FiguresRow) => row.status,
            cell: (row: FiguresRow) => (
              <Cell>
                <StatusDot status={row.status ?? 'unknown'} />
              </Cell>
            ),
          },
        ]
      : []),
    {
      id: 'guests',
      label: 'Guests',
      sortValue: row => row.guests,
      cell: row => (
        <CellText
          title={`${row.runningGuests} running`}
          description={`of ${row.guests}`}
        />
      ),
    },
    {
      id: 'cpu',
      label: 'CPUs assigned',
      sortValue: row => (row.cpus ? row.assignedCpus / row.cpus : undefined),
      cell: row => (
        <CellText
          title={formatRatio(row.assignedCpus, row.cpus)}
          description={`${row.assignedCpus} of ${row.cpus ?? '—'} CPUs`}
        />
      ),
    },
    {
      id: 'memory',
      label: 'Memory assigned',
      sortValue: memoryShare,
      cell: row => {
        const share = memoryShare(row);
        return (
          <CellText
            title={
              share === undefined
                ? '—'
                : `${formatPercent(share)}${share > 1 ? ', overcommitted' : ''}`
            }
            description={`${formatBytes(row.assignedMemory)} of ${
              row.memory ? formatBytes(row.memory.total) : '—'
            }`}
          />
        );
      },
    },
    {
      id: 'free',
      label: 'Free to assign',
      sortValue: freeToAssign,
      cell: row => (
        <CellText title={row.memory ? formatBytes(freeToAssign(row)) : '—'} />
      ),
    },
    {
      id: 'all',
      label: 'If all guests ran',
      sortValue: row =>
        row.memory?.total ? row.configuredMemory / row.memory.total : undefined,
      cell: row => (
        <CellText
          title={`${formatRatio(row.configuredCpus, row.cpus)} CPU`}
          description={`${
            row.memory?.total
              ? formatPercent(row.configuredMemory / row.memory.total)
              : '—'
          } memory`}
        />
      ),
    },
    {
      id: 'used',
      label: 'In use now',
      sortValue: row => row.cpu,
      cell: row =>
        row.cpu === undefined && !row.memory ? (
          <CellText title="—" />
        ) : (
          <CellText
            title={`${formatPercent(row.cpu)} CPU`}
            description={`${formatPercent(
              row.memory?.total
                ? row.memory.used / row.memory.total
                : undefined,
            )} memory`}
          />
        ),
    },
  ];
}

function storageColumns(
  paths: InventoryPaths,
  now: number,
): Column<StorageRow>[] {
  return [
    {
      id: 'storage',
      label: 'Storage',
      isRowHeader: true,
      sortValue: row => row.storage,
      cell: row => (
        <CellText
          title={row.storage}
          description={[row.type, row.shared ? 'shared' : row.nodes.join(', ')]
            .filter(Boolean)
            .join(', ')}
        />
      ),
    },
    {
      id: 'instance',
      label: 'Instance',
      sortValue: row => row.connectionTitle,
      cell: row => (
        <CellText
          title={row.connectionTitle}
          href={paths.instance(row.instance)}
        />
      ),
    },
    {
      id: 'usage',
      label: 'Used',
      sortValue: row => row.usage.used / row.usage.total,
      cell: row => (
        <CellText
          title={formatPercent(row.usage.used / row.usage.total)}
          description={`${formatBytes(row.usage.used)} of ${formatBytes(
            row.usage.total,
          )}`}
        />
      ),
    },
    {
      id: 'growth',
      label: 'Growth per day',
      sortValue: row => row.growthPerDay,
      cell: row => (
        <CellText
          title={formatGrowth(row.growthPerDay)}
          description={
            row.growthPerDay === undefined
              ? 'too little recorded'
              : 'over the last month'
          }
        />
      ),
    },
    {
      id: 'full',
      label: 'Full',
      // Storages that do not fill up come last.
      sortValue: row => row.fullAt,
      cell: row => {
        if (row.fullAt === undefined) {
          return <CellText title="—" />;
        }
        const soon = row.fullAt - now < SOON_DAYS * DAY_SECONDS;
        return (
          <CellText
            title={`${formatDaysUntil(row.fullAt, now)}${soon ? ', soon' : ''}`}
            description={formatDateTime(row.fullAt)}
          />
        );
      },
    },
  ];
}

function Section(props: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Flex direction="column" gap="2" role="group" aria-label={props.title}>
      <Text as="h2" variant="title-x-small">
        {props.title}
      </Text>
      <Text color="secondary">{props.description}</Text>
      {props.children}
    </Flex>
  );
}

/**
 * The "Capacity" tab of the Proxmox page: how much of each node is promised
 * to its guests, and when the storages run full.
 */
export function InventoryCapacity(props: { paths: InventoryPaths }) {
  const { paths } = props;
  const { value, error, loading, refresh } = useProxmoxCapacity();

  if (error && isNotAllowed(error)) {
    return <InventoryNotAllowed error={error} />;
  }
  if (!value) {
    return error ? (
      <DetailsError
        title="The Proxmox capacity could not be read"
        error={error}
        loading={loading}
        onRetry={refresh}
      />
    ) : (
      <DetailsSkeleton rows={8} />
    );
  }

  const now = Date.parse(value.generatedAt) / 1000;
  const nodes: FiguresRow[] = value.nodes.map(node => ({
    ...node,
    id: `${node.instance}/${node.node}`,
    title: node.node,
    description: node.connectionTitle,
    href: paths.node(node.instance, node.node),
  }));
  // The sums of a single node say nothing its row does not.
  const instances: FiguresRow[] = value.instances
    .filter(instance => instance.nodeCount > 1)
    .map(instance => ({
      ...instance,
      id: instance.instance,
      title: instance.connectionTitle,
      description: `${instance.nodeCount} nodes`,
      href: paths.instance(instance.instance),
    }));
  const storages: StorageRow[] = value.storages.map(storage => ({
    ...storage,
    id: `${storage.instance}/${storage.nodes.join('+')}/${storage.storage}`,
  }));

  return (
    <Flex direction="column" gap="6">
      <Flex justify="between" align="center" gap="4">
        <Text color="secondary">
          {`As of ${new Date(value.generatedAt).toLocaleString()}.`}
          {value.limited &&
            ' Your permissions cover a part of the Proxmox inventory; only that part is listed.'}
        </Text>
        <Button
          variant="secondary"
          size="small"
          isPending={loading}
          onPress={refresh}
        >
          Read again
        </Button>
      </Flex>

      {error && (
        <Alert
          status="warning"
          icon
          title="The Proxmox capacity could not be read again"
          description={`Showing the figures from before. ${error.message}`}
        />
      )}
      {value.warnings.length > 0 && (
        <Alert
          status="warning"
          icon
          title="Not everything could be read"
          description={
            <Flex direction="column" gap="1">
              {value.warnings.map(warning => (
                <Text key={warning}>{warning}</Text>
              ))}
            </Flex>
          }
        />
      )}

      <Section
        title="Nodes"
        description="What is promised to the running guests of each node, compared with what the node has. Memory that is assigned to a running guest is not free to assign, whether the guest uses it or not."
      >
        <InventoryTable
          label="Capacity of the nodes"
          rows={nodes}
          columns={figuresColumns('Node', true)}
          initialSort="name"
          empty="No node to show."
        />
      </Section>

      {instances.length > 0 && (
        <Section
          title="Instances"
          description="All nodes of an instance taken together."
        >
          <InventoryTable
            label="Capacity of the instances"
            rows={instances}
            columns={figuresColumns('Instance', false)}
            initialSort="name"
            empty="No instance to show."
          />
        </Section>
      )}

      <Section
        title="Storages"
        description={`How fast each storage has been filling up over the last month, and when it is full at that rate. Those that are full within ${SOON_DAYS} days are marked.`}
      >
        <InventoryTable
          label="Capacity of the storages"
          rows={storages}
          columns={storageColumns(paths, now)}
          initialSort="full"
          empty="No storage reports its size."
        />
      </Section>
    </Flex>
  );
}
