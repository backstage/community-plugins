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
  ProxmoxUsagePoint,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { Cell, CellText, Table, Text } from '@backstage/ui';
import { ReactNode } from 'react';
import { formatCount, formatDuration } from '../format';
import { Sparkline } from '../usage/Sparkline';
import { AmountUsage, CpuUsage } from '../usage/UsageBar';
import { KeyValueList, StatusDot, StatusTag } from './common';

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
export function NodeSummary(props: {
  details: ProxmoxNodeDetails;
  /** The usage of the last hour, to draw sparklines from. */
  history?: ProxmoxUsagePoint[];
}) {
  const { details, history } = props;
  return (
    <KeyValueList
      items={[
        { label: 'Status', value: <StatusTag status={details.status} /> },
        { label: 'Connection', value: details.connectionTitle },
        {
          label: 'CPU',
          value: (
            <CpuUsage cpu={details.cpu} cpus={details.cpus}>
              {history && (
                <Sparkline
                  points={history}
                  field="cpu"
                  max={1}
                  label="CPU usage over the last hour"
                />
              )}
            </CpuUsage>
          ),
        },
        {
          label: 'Memory',
          value: (
            <AmountUsage usage={details.memory} label="Memory">
              {history && (
                <Sparkline
                  points={history}
                  field="memoryUsed"
                  max={details.memory?.total}
                  label="Memory usage over the last hour"
                />
              )}
            </AmountUsage>
          ),
        },
        {
          label: 'Root filesystem',
          value: <AmountUsage usage={details.rootFs} label="Root filesystem" />,
        },
        {
          label: 'Swap',
          value: <AmountUsage usage={details.swap} label="Swap" />,
        },
        {
          label: 'Load average',
          value:
            details.loadAverage?.map(load => load.toFixed(2)).join(', ') ?? '',
        },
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
  /** The usage graphs, shown below the status. */
  usage?: ReactNode;
  /** The recent tasks, shown below the usage. */
  tasks?: ReactNode;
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
            {
              label: 'CPU',
              value: <CpuUsage cpu={details.cpu} cpus={details.cpus} />,
            },
            {
              label: 'Memory',
              value: <AmountUsage usage={details.memory} label="Memory" />,
            },
            {
              label: 'Root filesystem',
              value: (
                <AmountUsage usage={details.rootFs} label="Root filesystem" />
              ),
            },
            {
              label: 'Swap',
              value: <AmountUsage usage={details.swap} label="Swap" />,
            },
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

      {props.usage}

      {props.tasks}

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
                  <StatusDot status={guest.status} />
                </Cell>
              ),
            },
            {
              id: 'cpu',
              label: 'CPU',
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
