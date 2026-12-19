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
  ProxmoxGuestGroupDetails,
  ProxmoxGuestSummary,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { Alert, Cell, CellText, Flex, Table, Text } from '@backstage/ui';
import { ReactNode } from 'react';
import { formatCount } from '../format';
import { AmountUsage, CpuUsage } from '../usage/UsageBar';
import { describeSelector, KeyValueList, StatusDot } from './common';

const NO_PAGINATION = { type: 'none' } as const;

/** `3 guests, 2 running`. */
export function formatGroupCounts(details: ProxmoxGuestGroupDetails): string {
  return `${formatCount(details.guests.length, 'guest')}, ${
    details.runningCount
  } running`;
}

/**
 * The key facts of a group of guests: how many there are and what they use
 * together. Used by the overview card and at the top of the tab.
 */
export function GuestGroupSummary(props: {
  details: ProxmoxGuestGroupDetails;
}) {
  const { details } = props;
  const { missing } = details;
  const active = details.runningCount > 0;

  return (
    <Flex direction="column" gap="3">
      {missing.length > 0 && (
        <Alert
          status="warning"
          icon
          title={
            missing.length === 1
              ? `Guest ${missing[0]} was not found`
              : `Guests ${missing.join(', ')} were not found`
          }
          description={`Proxmox connection "${
            details.connectionTitle
          }" has no virtual machine or container with ${
            missing.length === 1 ? 'this id' : 'these ids'
          }.`}
        />
      )}
      {details.guests.length === 0 ? (
        <Text color="secondary">
          No virtual machine or container{' '}
          {details.selector.vmids
            ? `has the id ${describeSelector(details.selector)}`
            : `is ${describeSelector(details.selector)}`}{' '}
          on {details.connectionTitle}.
        </Text>
      ) : (
        <KeyValueList
          items={[
            { label: 'Connection', value: details.connectionTitle },
            { label: 'Guests', value: formatGroupCounts(details) },
            {
              label: 'CPU',
              value: (
                <CpuUsage
                  cpu={details.cpu}
                  cpus={details.cpus}
                  active={active}
                />
              ),
            },
            {
              label: 'Memory',
              value: (
                <AmountUsage
                  usage={details.memory}
                  label="Memory"
                  active={active}
                />
              ),
            },
            details.disk && {
              label: 'Disk',
              value: <AmountUsage usage={details.disk} label="Disk" />,
            },
          ]}
        />
      )}
    </Flex>
  );
}

/** The guests of a group with what they use together, for the tab. */
export function GuestGroupDetails(props: {
  details: ProxmoxGuestGroupDetails;
  /** Where the details of a member are shown, to make the guests links. */
  guestHref?: (guest: ProxmoxGuestSummary) => string;
  /** The usage graphs, shown below the summary. */
  usage?: ReactNode;
}) {
  const { details } = props;
  const guests = details.guests.map(guest => ({ ...guest, id: guest.vmid }));

  return (
    <>
      <EntityInfoCard title="Status">
        <GuestGroupSummary details={details} />
      </EntityInfoCard>

      {guests.length > 0 && props.usage}

      {guests.length > 0 && (
        <EntityInfoCard title={`Guests (${guests.length})`}>
          <Table
            data={guests}
            pagination={NO_PAGINATION}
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
                    title={guest.name ?? String(guest.vmid)}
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
                      guest.type === 'container'
                        ? 'Container'
                        : 'Virtual machine'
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
                id: 'node',
                label: 'Node',
                cell: guest => <CellText title={guest.node} />,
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
                cell: guest => (
                  <CellText title={guest.tags.join(', ') || '—'} />
                ),
              },
            ]}
          />
        </EntityInfoCard>
      )}
    </>
  );
}
