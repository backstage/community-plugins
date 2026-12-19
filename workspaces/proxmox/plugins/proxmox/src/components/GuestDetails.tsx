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

import { ProxmoxGuestDetails } from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { CellText, Table, Text } from '@backstage/ui';
import { formatBytes, formatCpu, formatDuration, formatUsage } from '../format';
import {
  listGuestConfig,
  parseGuestDisks,
  parseGuestNetworkDevices,
  parseGuestSettings,
} from '../guestConfig';
import { INLINE_ROW, KeyValue, KeyValueList, StatusTag } from './common';

const NO_PAGINATION = { type: 'none' } as const;

/** The status of a guest, with a note when it is a template. */
export function GuestStatus(props: { details: ProxmoxGuestDetails }) {
  const { details } = props;
  return (
    <span style={INLINE_ROW}>
      <StatusTag status={details.status} />
      {details.template && (
        <Text variant="body-medium" color="secondary">
          template
        </Text>
      )}
    </span>
  );
}

/**
 * CPU and memory of a guest: current usage while it runs, and what is
 * configured otherwise, as a stopped guest uses nothing.
 */
export function guestResources(details: ProxmoxGuestDetails): KeyValue[] {
  const running = details.status === 'running';
  return [
    {
      label: 'CPU',
      value: formatCpu(running ? details.cpu : undefined, details.cpus),
    },
    {
      label: 'Memory',
      value: running
        ? formatUsage(details.memory)
        : formatBytes(details.memory?.total),
    },
  ];
}

/** The key facts of a guest, for the overview card. */
export function GuestSummary(props: { details: ProxmoxGuestDetails }) {
  const { details } = props;
  return (
    <KeyValueList
      items={[
        { label: 'Status', value: <GuestStatus details={details} /> },
        { label: 'ID', value: String(details.vmid) },
        { label: 'Node', value: details.node },
        { label: 'Connection', value: details.connectionTitle },
        ...guestResources(details),
        details.status === 'running'
          ? { label: 'Uptime', value: formatDuration(details.uptime) }
          : undefined,
        details.tags.length
          ? { label: 'Tags', value: details.tags.join(', ') }
          : undefined,
      ]}
    />
  );
}

/** Everything Proxmox reports about a guest, for the tab. */
export function GuestDetails(props: { details: ProxmoxGuestDetails }) {
  const { details } = props;
  const running = details.status === 'running';
  const isContainer = details.type === 'container';

  const settings = parseGuestSettings(details.config);
  const disks = parseGuestDisks(details.config).map(disk => ({
    ...disk,
    id: disk.key,
  }));
  const networkDevices = parseGuestNetworkDevices(details.config).map(
    device => ({ ...device, id: device.key }),
  );
  const configuration = listGuestConfig(details.config).map(entry => ({
    ...entry,
    id: entry.key,
  }));

  return (
    <>
      <EntityInfoCard title="Status">
        <KeyValueList
          items={[
            { label: 'Status', value: <GuestStatus details={details} /> },
            { label: 'ID', value: String(details.vmid) },
            { label: 'Node', value: details.node },
            { label: 'Connection', value: details.connectionTitle },
            ...guestResources(details),
            details.swap
              ? { label: 'Swap', value: formatUsage(details.swap) }
              : undefined,
            details.disk && (isContainer || details.disk.used > 0)
              ? { label: 'Disk', value: formatUsage(details.disk) }
              : undefined,
            running
              ? { label: 'Uptime', value: formatDuration(details.uptime) }
              : undefined,
            running
              ? {
                  label: 'Network',
                  value: `${formatBytes(details.netIn)} in, ${formatBytes(
                    details.netOut,
                  )} out`,
                }
              : undefined,
            running
              ? {
                  label: 'Disk I/O',
                  value: `${formatBytes(details.diskRead)} read, ${formatBytes(
                    details.diskWrite,
                  )} written`,
                }
              : undefined,
            details.haState
              ? { label: 'High availability', value: details.haState }
              : undefined,
            details.lock ? { label: 'Lock', value: details.lock } : undefined,
            details.tags.length
              ? { label: 'Tags', value: details.tags.join(', ') }
              : undefined,
          ]}
        />
      </EntityInfoCard>

      <EntityInfoCard title="Settings">
        <KeyValueList items={settings} />
      </EntityInfoCard>

      <EntityInfoCard title={isContainer ? 'Mount points' : 'Disks'}>
        <Table
          data={disks}
          pagination={NO_PAGINATION}
          emptyState={
            <Text color="secondary">
              {isContainer ? 'No mount points.' : 'No disks.'}
            </Text>
          }
          columnConfig={[
            {
              id: 'key',
              label: isContainer ? 'Mount point' : 'Device',
              isRowHeader: true,
              cell: disk => (
                <CellText
                  title={disk.key}
                  description={
                    disk.mountPoint ??
                    (disk.media === 'cdrom' ? 'CD/DVD drive' : undefined)
                  }
                />
              ),
            },
            {
              id: 'storage',
              label: 'Storage',
              cell: disk => <CellText title={disk.storage ?? '—'} />,
            },
            {
              id: 'volume',
              label: 'Volume',
              cell: disk => <CellText title={disk.volume ?? '—'} />,
            },
            {
              id: 'size',
              label: 'Size',
              cell: disk => <CellText title={disk.size ?? '—'} />,
            },
            {
              id: 'options',
              label: 'Options',
              cell: disk => <CellText title={disk.options || '—'} />,
            },
          ]}
        />
      </EntityInfoCard>

      <EntityInfoCard title="Network devices">
        <Table
          data={networkDevices}
          pagination={NO_PAGINATION}
          emptyState={<Text color="secondary">No network devices.</Text>}
          columnConfig={[
            {
              id: 'key',
              label: 'Device',
              isRowHeader: true,
              cell: device => (
                <CellText title={device.key} description={device.name} />
              ),
            },
            {
              id: 'model',
              label: isContainer ? 'Type' : 'Model',
              cell: device => <CellText title={device.model ?? '—'} />,
            },
            {
              id: 'mac',
              label: 'MAC address',
              cell: device => <CellText title={device.mac ?? '—'} />,
            },
            {
              id: 'bridge',
              label: 'Bridge',
              cell: device => (
                <CellText
                  title={device.bridge ?? '—'}
                  description={device.vlan ? `VLAN ${device.vlan}` : undefined}
                />
              ),
            },
            {
              id: 'ip',
              label: 'IP address',
              isHidden: !isContainer,
              cell: device => <CellText title={device.ip ?? '—'} />,
            },
            {
              id: 'firewall',
              label: 'Firewall',
              cell: device => (
                <CellText title={device.firewall ? 'Yes' : 'No'} />
              ),
            },
            {
              id: 'options',
              label: 'Options',
              cell: device => <CellText title={device.options || '—'} />,
            },
          ]}
        />
      </EntityInfoCard>

      <EntityInfoCard title="All configuration">
        <Table
          data={configuration}
          pagination={NO_PAGINATION}
          columnConfig={[
            {
              id: 'key',
              label: 'Key',
              isRowHeader: true,
              cell: entry => <CellText title={entry.key} />,
            },
            {
              id: 'value',
              label: 'Value',
              cell: entry => <CellText title={entry.value} />,
            },
          ]}
        />
      </EntityInfoCard>
    </>
  );
}
