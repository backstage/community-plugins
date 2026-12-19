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
  ProxmoxGuestSummary,
  ProxmoxNodeDetails,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { Cell, CellText, Table, Text } from '@backstage/ui';
import { formatCount, formatCpu, formatDuration, formatUsage } from '../format';
import { KeyValueList, StatusTag } from './common';

const NO_PAGINATION = { type: 'none' } as const;

/** Counts guests by type: `2 virtual machines, 1 container`. */
export function formatGuestCounts(
  vmCount: number,
  containerCount: number,
): string {
  return `${formatCount(vmCount, 'virtual machine')}, ${formatCount(
    containerCount,
    'container',
  )}`;
}

function countGuests(guests: ProxmoxGuestSummary[]): string {
  const containers = guests.filter(guest => guest.type === 'container').length;
  return formatGuestCounts(guests.length - containers, containers);
}

/** The key facts of a node, for the overview card. */
export function NodeSummary(props: { details: ProxmoxNodeDetails }) {
  const { details } = props;
  return (
    <KeyValueList
      items={[
        { label: 'Status', value: <StatusTag status={details.status} /> },
        { label: 'Connection', value: details.connectionTitle },
        { label: 'CPU', value: formatCpu(details.cpu, details.cpus) },
        { label: 'Memory', value: formatUsage(details.memory) },
        { label: 'Uptime', value: formatDuration(details.uptime) },
        { label: 'Guests', value: countGuests(details.guests) },
      ]}
    />
  );
}

/** Everything Proxmox reports about a node, for the tab. */
export function NodeDetails(props: {
  details: ProxmoxNodeDetails;
  /** Where the page of a guest is, to make the guests links. */
  guestHref?: (guest: ProxmoxGuestSummary) => string;
}) {
  const { details } = props;
  const guests = details.guests.map(guest => ({ ...guest, id: guest.vmid }));

  return (
    <>
      <EntityInfoCard title="Status">
        <KeyValueList
          items={[
            { label: 'Status', value: <StatusTag status={details.status} /> },
            { label: 'Connection', value: details.connectionTitle },
            { label: 'Proxmox VE version', value: details.pveVersion },
            { label: 'Kernel', value: details.kernelVersion },
            {
              label: 'CPU model',
              value:
                details.cpuModel && details.cpuSockets
                  ? `${details.cpuModel} (${formatCount(
                      details.cpuSockets,
                      'socket',
                    )})`
                  : details.cpuModel,
            },
            { label: 'CPU', value: formatCpu(details.cpu, details.cpus) },
            { label: 'Memory', value: formatUsage(details.memory) },
            { label: 'Swap', value: formatUsage(details.swap) },
            { label: 'Root filesystem', value: formatUsage(details.rootFs) },
            {
              label: 'Load average',
              value: details.loadAverage
                ?.map(load => load.toFixed(2))
                .join(', '),
            },
            { label: 'Uptime', value: formatDuration(details.uptime) },
          ].map(item => ({ ...item, value: item.value ?? '' }))}
        />
      </EntityInfoCard>

      <EntityInfoCard title={`Guests (${countGuests(details.guests)})`}>
        <Table
          data={guests}
          pagination={NO_PAGINATION}
          emptyState={
            <Text color="secondary">
              No virtual machines or containers on this node.
            </Text>
          }
          columnConfig={[
            {
              id: 'vmid',
              label: 'ID',
              isRowHeader: true,
              cell: guest => <CellText title={String(guest.vmid)} />,
            },
            {
              id: 'name',
              label: 'Name',
              cell: guest => (
                <CellText
                  title={guest.name ?? '—'}
                  description={guest.template ? 'template' : undefined}
                  href={props.guestHref?.(guest)}
                />
              ),
            },
            {
              id: 'type',
              label: 'Type',
              cell: guest => (
                <CellText
                  title={
                    guest.type === 'container' ? 'Container' : 'Virtual machine'
                  }
                />
              ),
            },
            {
              id: 'status',
              label: 'Status',
              cell: guest => (
                <Cell>
                  <StatusTag status={guest.status} />
                </Cell>
              ),
            },
            {
              id: 'tags',
              label: 'Tags',
              cell: guest => <CellText title={guest.tags.join(', ') || '—'} />,
            },
          ]}
        />
      </EntityInfoCard>
    </>
  );
}
