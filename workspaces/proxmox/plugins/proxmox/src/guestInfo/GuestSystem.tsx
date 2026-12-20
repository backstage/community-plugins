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
  ProxmoxGuestDetails,
  ProxmoxGuestInfo,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { Cell, CellText, Flex, Table, Text } from '@backstage/ui';
import { KeyValueList } from '../components/common';
import { GuestInfoFetcher, isRunningGuest, useGuestInfo } from './useGuestInfo';

const NO_PAGINATION = { type: 'none' } as const;

function Interfaces(props: { info: ProxmoxGuestInfo }) {
  const interfaces = props.info.interfaces.map(item => ({
    ...item,
    id: item.name,
  }));
  return (
    <Table
      data={interfaces}
      pagination={NO_PAGINATION}
      emptyState={
        <Text color="secondary">The guest reports no network interfaces.</Text>
      }
      columnConfig={[
        {
          id: 'name',
          label: 'Interface',
          isRowHeader: true,
          cell: item => <CellText title={item.name} />,
        },
        {
          id: 'addresses',
          label: 'IP addresses',
          // One address a line: several of them do not fit in a cell that
          // cuts its text off.
          cell: item =>
            item.addresses.length ? (
              <Cell>
                <Flex direction="column" gap="1">
                  {item.addresses.map(address => (
                    <Text key={address} variant="body-medium">
                      {address}
                    </Text>
                  ))}
                </Flex>
              </Cell>
            ) : (
              <CellText title="—" />
            ),
        },
        {
          id: 'macAddress',
          label: 'MAC address',
          cell: item => <CellText title={item.macAddress ?? '—'} />,
        },
      ]}
    />
  );
}

/**
 * The "Guest system" card: what a running guest reports from the inside, or
 * why there is nothing to show. It reads on its own, so that a guest that
 * takes long to answer holds nothing else up.
 *
 * @param fetchInfo - must be stable (memoized)
 */
export function GuestSystem(props: {
  details: ProxmoxGuestDetails;
  fetchInfo: GuestInfoFetcher;
}) {
  const { details } = props;
  const { value: info, error, denied } = useGuestInfo(details, props.fetchInfo);
  const name = `${details.name ?? details.vmid} (${details.vmid})`;
  // What the user may not read is left out, instead of a card that says so.
  if (denied) {
    return null;
  }

  let body;
  if (!isRunningGuest(details)) {
    body = (
      <Text color="secondary">
        {details.template
          ? `${name} is a template; there is no guest system to ask.`
          : `${name} is not running, so its addresses are not known.`}
      </Text>
    );
  } else if (info?.unavailable) {
    body = <Text color="secondary">{info.unavailable.message}.</Text>;
  } else if (info) {
    const facts = [
      info.hostname ? { label: 'Hostname', value: info.hostname } : undefined,
      info.os ? { label: 'Operating system', value: info.os } : undefined,
      info.kernel ? { label: 'Kernel', value: info.kernel } : undefined,
    ].filter(Boolean);
    body = (
      <Flex direction="column" gap="4">
        {facts.length > 0 && <KeyValueList items={facts} />}
        <Interfaces info={info} />
      </Flex>
    );
  } else if (error) {
    body = (
      <Text color="secondary">
        The guest system could not be read: {error.message}
      </Text>
    );
  } else {
    body = <Text color="secondary">Asking the guest…</Text>;
  }

  return <EntityInfoCard title="Guest system">{body}</EntityInfoCard>;
}
