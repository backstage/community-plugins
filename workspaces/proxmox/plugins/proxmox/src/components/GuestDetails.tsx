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
  ProxmoxGuestProtection,
  ProxmoxUsagePoint,
} from '@backstage-community/plugin-proxmox-common';
import { ReactNode } from 'react';
import { Sparkline } from '../usage/Sparkline';
import { AmountUsage, CpuUsage } from '../usage/UsageBar';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { CellText, Table, Text } from '@backstage/ui';
import { formatBytes, formatDuration } from '../format';
import {
  listGuestConfig,
  parseGuestDisks,
  parseGuestNetworkDevices,
  parseGuestSettings,
} from '../guestConfig';
import { LastBackup } from '../protection/GuestProtection';
import { INLINE_ROW, KeyValue, KeyValueList, StatusDot } from './common';

const NO_PAGINATION = { type: 'none' } as const;

/** The status of a guest, with a note when it is a template. */
export function GuestStatus(props: { details: ProxmoxGuestDetails }) {
  const { details } = props;
  return (
    <span style={INLINE_ROW}>
      <StatusDot status={details.status} />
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
export function guestResources(
  details: ProxmoxGuestDetails,
  history?: ProxmoxUsagePoint[],
): KeyValue[] {
  const running = details.status === 'running';
  const { swap, disk } = details;
  const rows: KeyValue[] = [
    {
      label: 'CPU',
      value: (
        <CpuUsage cpu={details.cpu} cpus={details.cpus} active={running}>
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
        <AmountUsage usage={details.memory} label="Memory" active={running}>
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
  ];
  if (swap) {
    rows.push({
      label: 'Swap',
      value: <AmountUsage usage={swap} label="Swap" active={running} />,
    });
  }
  // A virtual machine reports no disk usage; its disks are listed instead.
  if (disk && (details.type === 'container' || disk.used > 0)) {
    rows.push({
      label: 'Disk',
      value: <AmountUsage usage={disk} label="Disk" active={disk.used > 0} />,
    });
  }
  return rows;
}

/** The key facts of a guest, for the overview card. */
export function GuestSummary(props: {
  details: ProxmoxGuestDetails;
  /** The usage of the last hour, to draw sparklines from. */
  history?: ProxmoxUsagePoint[];
  /** The addresses the guest can be reached at, when they are known. */
  addresses?: string[];
  /** The snapshots and backups, when they are known. */
  protection?: ProxmoxGuestProtection;
}) {
  const { details } = props;
  return (
    <KeyValueList
      items={[
        { label: 'Status', value: <GuestStatus details={details} /> },
        { label: 'ID', value: String(details.vmid) },
        { label: 'Node', value: details.node },
        { label: 'Connection', value: details.connectionTitle },
        props.addresses?.length
          ? { label: 'IP addresses', value: props.addresses.join(', ') }
          : undefined,
        ...guestResources(details, props.history),
        details.status === 'running'
          ? { label: 'Uptime', value: formatDuration(details.uptime) }
          : undefined,
        details.tags.length
          ? { label: 'Tags', value: details.tags.join(', ') }
          : undefined,
        props.protection
          ? {
              label: 'Last backup',
              value: <LastBackup protection={props.protection} />,
            }
          : undefined,
      ]}
    />
  );
}

/**
 * Status and settings next to each other where there is room for two
 * columns, and below each other on smaller screens.
 */
const SIDE_BY_SIDE = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 30rem), 1fr))',
  gap: 'var(--bui-space-4)',
} as const;

/** Everything Proxmox reports about a guest, for the tab. */
export function GuestDetails(props: {
  details: ProxmoxGuestDetails;
  /** The usage graphs, shown below the status. */
  usage?: ReactNode;
  /** What the guest reports from the inside, shown below the graphs. */
  guestSystem?: ReactNode;
  /** The snapshots and backups, shown below the guest system. */
  protection?: ReactNode;
  /** The recent tasks, shown below the snapshots and backups. */
  tasks?: ReactNode;
}) {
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
      <div style={SIDE_BY_SIDE}>
        <EntityInfoCard title="Status">
          <KeyValueList
            items={[
              { label: 'Status', value: <GuestStatus details={details} /> },
              { label: 'ID', value: String(details.vmid) },
              { label: 'Node', value: details.node },
              { label: 'Connection', value: details.connectionTitle },
              ...guestResources(details),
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
                    value: `${formatBytes(
                      details.diskRead,
                    )} read, ${formatBytes(details.diskWrite)} written`,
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
      </div>

      {props.usage}

      {props.guestSystem}

      {props.protection}

      {props.tasks}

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
