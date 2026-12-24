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
import { ProxmoxMaintenanceNode } from '@backstage-community/plugin-proxmox-common';
import {
  DetailsError,
  DetailsSkeleton,
  InventoryNotAllowed,
  isNotAllowed,
  StatusDot,
} from '../components/common';
import { formatDuration } from '../format';
import { useProxmoxMaintenance } from '../hooks/useProxmoxMaintenance';
import { Column, InventoryTable } from '../inventory/InventoryTables';
import { InventoryPaths } from '../routes';

type Row = ProxmoxMaintenanceNode & { id: string };

/** What is to do on a node, the most pressing first. */
export function describeState(node: ProxmoxMaintenanceNode): string {
  if (node.newerKernel) {
    return 'reboot pending';
  }
  if (node.pendingUpdates) {
    return 'updates pending';
  }
  if (node.pendingUpdates === 0 && node.runningKernel) {
    return 'up to date';
  }
  return '—';
}

const STATE_ORDER = ['reboot pending', 'updates pending', '—', 'up to date'];

function columns(paths: InventoryPaths): Column<Row>[] {
  return [
    {
      id: 'node',
      label: 'Node',
      isRowHeader: true,
      sortValue: row => row.node,
      cell: row => (
        <CellText
          title={row.node}
          description={row.connectionTitle}
          href={paths.node(row.instance, row.node)}
        />
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortValue: row => row.status,
      cell: row => (
        <Cell>
          <StatusDot status={row.status} />
        </Cell>
      ),
    },
    {
      id: 'state',
      label: 'To do',
      // Nodes that wait for a reboot first, then by name.
      sortValue: row =>
        `${STATE_ORDER.indexOf(describeState(row))} ${row.node}`,
      cell: row => (
        <CellText
          title={describeState(row)}
          description={
            row.newerKernel ? `into kernel ${row.newerKernel}` : undefined
          }
        />
      ),
    },
    {
      id: 'updates',
      label: 'Pending updates',
      sortValue: row => row.pendingUpdates,
      cell: row => (
        <CellText
          title={
            row.pendingUpdates === undefined
              ? '—'
              : `${row.pendingUpdates} package${
                  row.pendingUpdates === 1 ? '' : 's'
                }`
          }
        />
      ),
    },
    {
      id: 'version',
      label: 'Version',
      sortValue: row => row.version,
      cell: row => (
        <CellText
          title={row.version ?? '—'}
          description={
            row.runningKernel ? `kernel ${row.runningKernel}` : undefined
          }
        />
      ),
    },
    {
      id: 'uptime',
      label: 'Uptime',
      sortValue: row => row.uptime,
      cell: row => (
        <CellText
          title={row.uptime === undefined ? '—' : formatDuration(row.uptime)}
        />
      ),
    },
    {
      id: 'guests',
      label: 'Guests to move',
      sortValue: row => row.runningGuests,
      cell: row => (
        <CellText
          title={`${row.runningGuests} running`}
          description={`of ${row.guests}`}
        />
      ),
    },
  ];
}

/**
 * The "Maintenance" tab of the Proxmox page: which nodes have updates
 * pending or wait for a reboot, and how many guests run on them.
 */
export function InventoryMaintenance(props: { paths: InventoryPaths }) {
  const { paths } = props;
  const { value, error, loading, refresh } = useProxmoxMaintenance();

  if (error && isNotAllowed(error)) {
    return <InventoryNotAllowed error={error} />;
  }
  if (!value) {
    return error ? (
      <DetailsError
        title="The Proxmox maintenance view could not be read"
        error={error}
        loading={loading}
        onRetry={refresh}
      />
    ) : (
      <DetailsSkeleton rows={8} />
    );
  }

  const rows: Row[] = value.nodes.map(node => ({
    ...node,
    id: `${node.instance}/${node.node}`,
  }));
  const waiting = rows.filter(row => row.newerKernel).length;

  return (
    <Flex direction="column" gap="4">
      <Flex justify="between" align="center" gap="4">
        <Text color="secondary">
          {`Waiting for a reboot: ${waiting} of ${rows.length} node${
            rows.length === 1 ? '' : 's'
          }, as of ${new Date(value.generatedAt).toLocaleString()}.`}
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
          title="The Proxmox maintenance view could not be read again"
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

      <Text color="secondary">
        A node waits for a reboot when it has a newer kernel installed than the
        one it runs. Pending updates are as of the last time the node refreshed
        its package lists. To empty a node before a reboot, run the action
        proxmox:drain-node, which moves its running guests to the other nodes.
      </Text>
      <InventoryTable
        label="Maintenance of the nodes"
        rows={rows}
        columns={columns(paths)}
        initialSort="state"
        empty="No node to show."
      />
    </Flex>
  );
}
