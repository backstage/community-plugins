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
  ProxmoxInstanceDetails,
  ProxmoxNodeSummary,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { Cell, CellText, Table, Text } from '@backstage/ui';
import {
  formatCount,
  formatCpu,
  formatDuration,
  formatUsage,
  UNAVAILABLE,
} from '../format';
import { KeyValue, KeyValueList, StatusTag } from './common';
import { formatGuestCounts } from './NodeDetails';

const NO_PAGINATION = { type: 'none' } as const;

function instanceFacts(details: ProxmoxInstanceDetails): KeyValue[] {
  const online = details.nodes.filter(node => node.status === 'online').length;
  return [
    { label: 'Connection', value: details.connectionTitle },
    { label: 'Address', value: details.instance },
    { label: 'Proxmox VE version', value: details.version ?? '' },
    { label: 'Cluster', value: details.clusterName ?? 'Standalone node' },
    {
      label: 'Nodes',
      value: `${formatCount(details.nodes.length, 'node')}, ${online} online`,
    },
    {
      label: 'Guests',
      value: formatGuestCounts(details.vmCount, details.containerCount),
    },
  ];
}

/** The key facts of an instance, for the overview card. */
export function InstanceSummary(props: { details: ProxmoxInstanceDetails }) {
  return <KeyValueList items={instanceFacts(props.details)} />;
}

/** Everything the plugin shows about an instance, for the tab. */
export function InstanceDetails(props: {
  details: ProxmoxInstanceDetails;
  /** Where the page of a node is, to make the nodes links. */
  nodeHref?: (node: ProxmoxNodeSummary) => string;
}) {
  const { details } = props;
  const nodes = details.nodes.map(node => ({ ...node, id: node.node }));

  return (
    <>
      <EntityInfoCard title="Instance">
        <KeyValueList items={instanceFacts(details)} />
      </EntityInfoCard>

      <EntityInfoCard title="Nodes">
        <Table
          data={nodes}
          pagination={NO_PAGINATION}
          emptyState={<Text color="secondary">No nodes.</Text>}
          columnConfig={[
            {
              id: 'node',
              label: 'Node',
              isRowHeader: true,
              cell: node => (
                <CellText title={node.node} href={props.nodeHref?.(node)} />
              ),
            },
            {
              id: 'status',
              label: 'Status',
              cell: node => (
                <Cell>
                  <StatusTag status={node.status} />
                </Cell>
              ),
            },
            {
              id: 'cpu',
              label: 'CPU',
              cell: node => (
                <CellText
                  title={formatCpu(node.cpu, node.cpus)}
                  color={
                    formatCpu(node.cpu, node.cpus) === UNAVAILABLE
                      ? 'secondary'
                      : 'primary'
                  }
                />
              ),
            },
            {
              id: 'memory',
              label: 'Memory',
              cell: node => (
                <CellText
                  title={formatUsage(node.memory)}
                  color={node.memory ? 'primary' : 'secondary'}
                />
              ),
            },
            {
              id: 'uptime',
              label: 'Uptime',
              cell: node => (
                <CellText
                  title={formatDuration(node.uptime)}
                  color={node.uptime === undefined ? 'secondary' : 'primary'}
                />
              ),
            },
          ]}
        />
      </EntityInfoCard>
    </>
  );
}
