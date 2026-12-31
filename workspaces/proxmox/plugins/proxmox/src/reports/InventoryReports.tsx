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

import { EntityRefLink } from '@backstage/plugin-catalog-react';
import { Alert, Button, Cell, CellText, Flex, Text } from '@backstage/ui';
import {
  PROXMOX_REPORT_FINDING_KINDS,
  ProxmoxReportFinding,
  ProxmoxReportFindingKind,
} from '@backstage-community/plugin-proxmox-common';
import {
  DetailsError,
  DetailsSkeleton,
  InventoryNotAllowed,
  isNotAllowed,
  StatusDot,
} from '../components/common';
import {
  formatAge,
  formatBytes,
  formatDateTime,
  formatPercent,
} from '../format';
import { useProxmoxReport } from '../hooks/useProxmoxReport';
import { Column, InventoryTable } from '../inventory/InventoryTables';
import { InventoryPaths } from '../routes';

type Row = ProxmoxReportFinding & { id: string };

/** How the kinds of findings are called and explained. */
export const KINDS: Record<
  ProxmoxReportFindingKind,
  { title: string; description: string; nothing: string }
> = {
  'no-entity': {
    title: 'Not in the catalog',
    description:
      'Virtual machines and containers that no catalog entity refers to. Nobody is on record as their owner.',
    nothing: 'Every guest is referred to by a catalog entity.',
  },
  'missing-target': {
    title: 'Missing in Proxmox',
    description:
      'Catalog entities whose Proxmox annotations name something that does not exist.',
    nothing: 'Every entity points at something that exists.',
  },
  'stopped-with-disk': {
    title: 'Stopped, with disk',
    description:
      'Stopped virtual machines and containers that still have disk space allocated.',
    nothing: 'No stopped guest holds disk space.',
  },
  oversized: {
    title: 'Oversized',
    description:
      'Guests that ran all week and used on average less than 10 % of their CPUs or less than 30 % of their memory.',
    nothing: 'No guest that ran all week looks oversized.',
  },
  'no-backup-job': {
    title: 'No backup job',
    description: 'Virtual machines and containers that no backup job covers.',
    nothing: 'Every guest is covered by a backup job.',
  },
  'stale-backup': {
    title: 'No recent backup',
    description:
      'Virtual machines and containers whose last good backup is more than eight days old, or that were never backed up. A backup whose verification failed does not count.',
    nothing: 'Every guest was backed up within the last eight days.',
  },
};

const text = (id: string, label: string, value: (row: Row) => string) => ({
  id,
  label,
  sortValue: value,
  cell: (row: Row) => <CellText title={value(row) || '—'} />,
});

function columnsOf(
  kind: ProxmoxReportFindingKind,
  paths: InventoryPaths,
  /** When the report was made, in seconds since the epoch. */
  generatedAt: number,
): Column<Row>[] {
  const guest: Column<Row> = {
    id: 'guest',
    label: 'Guest',
    isRowHeader: true,
    sortValue: row => row.guest?.name ?? String(row.guest?.vmid ?? ''),
    cell: row => (
      <CellText
        title={row.guest?.name ?? String(row.guest?.vmid)}
        description={`${
          row.guest?.type === 'container' ? 'Container' : 'Virtual machine'
        } ${row.guest?.vmid}`}
        href={
          row.instance && row.guest
            ? paths.guest(row.instance, row.guest.vmid)
            : undefined
        }
      />
    ),
  };
  const instance: Column<Row> = {
    id: 'instance',
    label: 'Instance',
    sortValue: row => row.connectionTitle ?? '',
    cell: row => (
      <CellText
        title={row.connectionTitle ?? '—'}
        description={row.guest ? `node ${row.guest.node}` : undefined}
        href={row.instance ? paths.instance(row.instance) : undefined}
      />
    ),
  };
  const status: Column<Row> = {
    id: 'status',
    label: 'Status',
    sortValue: row => row.guest?.status,
    cell: row => (
      <Cell>{row.guest && <StatusDot status={row.guest.status} />}</Cell>
    ),
  };
  const pool = text('pool', 'Pool', row => row.guest?.pool ?? '');
  const tags = text('tags', 'Tags', row => row.guest?.tags.join(', ') ?? '');

  switch (kind) {
    case 'missing-target':
      return [
        {
          id: 'entity',
          label: 'Entity',
          isRowHeader: true,
          sortValue: row => row.entityRef,
          cell: row => (
            <Cell>
              {row.entityRef && <EntityRefLink entityRef={row.entityRef} />}
            </Cell>
          ),
        },
        instance,
        {
          id: 'message',
          label: 'What is missing',
          sortValue: row => row.message,
          // A sentence; it is wrapped instead of cut off.
          cell: row => (
            <Cell>
              <Text style={{ whiteSpace: 'normal' }}>{row.message}</Text>
            </Cell>
          ),
        },
      ];
    case 'stopped-with-disk':
      return [
        guest,
        instance,
        {
          id: 'disk',
          label: 'Disk allocated',
          sortValue: row => row.diskSize,
          cell: row => <CellText title={formatBytes(row.diskSize)} />,
        },
        pool,
        tags,
      ];
    case 'oversized':
      return [
        guest,
        instance,
        {
          id: 'cpu',
          label: 'CPU, average of the week',
          sortValue: row => row.cpu,
          cell: row => (
            <CellText
              title={
                row.cpu === undefined
                  ? '—'
                  : `${formatPercent(row.cpu)} of ${row.cpus} CPUs`
              }
              description={
                row.oversized?.includes('cpu') ? 'oversized' : undefined
              }
            />
          ),
        },
        {
          id: 'memory',
          label: 'Memory, average of the week',
          sortValue: row =>
            row.memory ? row.memory.used / row.memory.total : undefined,
          cell: row => (
            <CellText
              title={
                row.memory
                  ? `${formatPercent(
                      row.memory.used / row.memory.total,
                    )} of ${formatBytes(row.memory.total)}`
                  : '—'
              }
              description={
                row.oversized?.includes('memory') ? 'oversized' : undefined
              }
            />
          ),
        },
        pool,
      ];
    case 'stale-backup':
      return [
        guest,
        instance,
        {
          id: 'lastBackup',
          label: 'Last backup',
          // Never backed up sorts before the oldest backup.
          sortValue: row => row.lastBackup ?? 0,
          cell: row => (
            <CellText
              title={
                row.lastBackup === undefined
                  ? 'never'
                  : formatAge(row.lastBackup, generatedAt)
              }
              description={
                row.lastBackup === undefined
                  ? undefined
                  : formatDateTime(row.lastBackup)
              }
            />
          ),
        },
        status,
        pool,
      ];
    default:
      return [guest, instance, status, pool, tags];
  }
}

/**
 * The "Reports" tab of the Proxmox page: where Proxmox and the catalog have
 * drifted apart, and which guests hold resources they do not use.
 */
export function InventoryReports(props: { paths: InventoryPaths }) {
  const { paths } = props;
  const { value, error, loading, refresh } = useProxmoxReport();

  if (error && isNotAllowed(error)) {
    return <InventoryNotAllowed error={error} />;
  }
  if (!value) {
    return error ? (
      <DetailsError
        title="The Proxmox report could not be made"
        error={error}
        loading={loading}
        onRetry={refresh}
      />
    ) : (
      <DetailsSkeleton rows={8} />
    );
  }

  const rows: Row[] = value.findings.map((finding, index) => ({
    ...finding,
    id: `${finding.kind}/${finding.instance}/${
      finding.guest?.vmid ?? finding.entityRef
    }/${index}`,
  }));

  return (
    <Flex direction="column" gap="6">
      <Flex justify="between" align="center" gap="4">
        <Text color="secondary">
          {`${rows.length} finding${
            rows.length === 1 ? '' : 's'
          }, as of ${new Date(value.generatedAt).toLocaleString()}.`}
          {value.limited &&
            ' Your permissions cover a part of the Proxmox inventory; the report is about that part.'}
        </Text>
        <Button
          variant="secondary"
          size="small"
          isPending={loading}
          onPress={refresh}
        >
          Make the report again
        </Button>
      </Flex>

      {error && (
        <Alert
          status="warning"
          icon
          title="The Proxmox report could not be made again"
          description={`Showing the report from before. ${error.message}`}
        />
      )}
      {value.warnings.length > 0 && (
        <Alert
          status="warning"
          icon
          title="Not everything could be checked"
          description={
            <Flex direction="column" gap="1">
              {value.warnings.map(warning => (
                <Text key={warning}>{warning}</Text>
              ))}
            </Flex>
          }
        />
      )}

      {PROXMOX_REPORT_FINDING_KINDS.map(kind => {
        const found = rows.filter(row => row.kind === kind);
        const { title, description, nothing } = KINDS[kind];
        return (
          <Flex
            key={kind}
            direction="column"
            gap="2"
            role="group"
            aria-label={title}
          >
            <Text as="h2" variant="title-x-small">
              {`${title} (${found.length})`}
            </Text>
            <Text color="secondary">{description}</Text>
            {found.length > 0 ? (
              <InventoryTable
                label={title}
                rows={found}
                columns={columnsOf(
                  kind,
                  paths,
                  Date.parse(value.generatedAt) / 1000,
                )}
                initialSort={kind === 'missing-target' ? 'entity' : 'guest'}
                empty={nothing}
              />
            ) : (
              <Text>{nothing}</Text>
            )}
          </Flex>
        );
      })}
    </Flex>
  );
}
