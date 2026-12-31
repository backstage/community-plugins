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
  ProxmoxHealthLevel,
  ProxmoxInstanceHealth,
  proxmoxHealthReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import {
  Flex,
  HeaderMetadataStatus,
  HeaderMetadataStatusProps,
  Text,
} from '@backstage/ui';
import { ReactNode, useCallback } from 'react';
import { KeyValue, KeyValueList } from '../components/common';
import { formatCount } from '../format';
import { HISTORY_INTERVAL_MS, usePolledValue } from '../hooks/usePolledValue';

/** Reads the health of an instance. */
export type InstanceHealthFetcher = () => Promise<ProxmoxInstanceHealth>;

type Color = HeaderMetadataStatusProps['color'];

const LEVELS: Record<ProxmoxHealthLevel, { label: string; color: Color }> = {
  ok: { label: 'healthy', color: 'success' },
  warning: { label: 'needs attention', color: 'warning' },
  critical: { label: 'critical', color: 'danger' },
};

const CEPH_COLORS: Record<string, Color> = {
  HEALTH_OK: 'success',
  HEALTH_ERR: 'danger',
};

/** The HA states that mean a service is not where it should be. */
const TROUBLED: Record<string, 'danger' | 'warning'> = {
  error: 'danger',
  fence: 'danger',
  recovery: 'warning',
};

function Lines(props: { children: ReactNode }) {
  return (
    <Flex direction="column" gap="1">
      {props.children}
    </Flex>
  );
}

function Line(props: {
  children: ReactNode;
  color?: 'primary' | 'secondary' | 'danger' | 'warning';
}) {
  return (
    <Text
      variant="body-medium"
      color={props.color ?? 'primary'}
      style={{ overflowWrap: 'anywhere' }}
    >
      {props.children}
    </Text>
  );
}

function quorum(health: ProxmoxInstanceHealth): ReactNode {
  if (!health.cluster) {
    return <Line color="secondary">not needed, standalone node</Line>;
  }
  if (health.cluster.quorate === undefined) {
    return <Line color="secondary">unknown</Line>;
  }
  return health.cluster.quorate ? (
    <Line>quorate</Line>
  ) : (
    <Line color="danger">no quorum</Line>
  );
}

function nodes(health: ProxmoxInstanceHealth): ReactNode {
  const online = health.nodes.filter(node => node.status === 'online');
  // What is not online, by what Proxmox says about it: offline, unknown.
  const others = new Map<string, string[]>();
  for (const node of health.nodes) {
    if (node.status !== 'online') {
      others.set(node.status, [...(others.get(node.status) ?? []), node.node]);
    }
  }
  return (
    <Lines>
      <Line>
        {online.length} of {formatCount(health.nodes.length, 'node')} online
      </Line>
      {[...others].map(([status, names]) => (
        <Line key={status} color="warning">
          {status}: {names.join(', ')}
        </Line>
      ))}
    </Lines>
  );
}

function highAvailability(health: ProxmoxInstanceHealth): ReactNode {
  const { ha } = health;
  if (!ha) {
    return <Line color="secondary">unknown</Line>;
  }
  if (!ha.services.length) {
    return <Line color="secondary">not used</Line>;
  }
  const troubled = ha.services.filter(service => TROUBLED[service.state]);
  return (
    <Lines>
      <Line>
        {formatCount(ha.services.length, 'service')}
        {troubled.length ? '' : ', all fine'}
        {ha.manager ? `, managed by ${ha.manager}` : ''}
      </Line>
      {troubled.map(service => (
        <Line key={service.id} color={TROUBLED[service.state]}>
          {service.id}
          {service.node ? ` on ${service.node}` : ''}: {service.state}
        </Line>
      ))}
    </Lines>
  );
}

function ceph(reported: NonNullable<ProxmoxInstanceHealth['ceph']>): ReactNode {
  return (
    <Lines>
      <HeaderMetadataStatus
        label={reported.status}
        color={CEPH_COLORS[reported.status] ?? 'warning'}
      />
      {reported.checks.map(check => (
        <Line
          key={check.name}
          color={check.severity === 'HEALTH_ERR' ? 'danger' : 'warning'}
        >
          {check.name}
          {check.summary ? `: ${check.summary}` : ''}
        </Line>
      ))}
    </Lines>
  );
}

function updates(health: ProxmoxInstanceHealth): ReactNode {
  // A node that is offline cannot be asked, and is named with the nodes.
  const online = health.nodes.filter(node => node.status !== 'offline');
  const known = online.filter(node => node.pendingUpdates !== undefined);
  if (!known.length) {
    return <Line color="secondary">unknown</Line>;
  }
  if (
    known.length === online.length &&
    known.every(node => node.pendingUpdates === 0)
  ) {
    return <Line>none pending</Line>;
  }
  return (
    <Lines>
      {online.map(node => {
        let text = 'unknown';
        if (node.pendingUpdates !== undefined) {
          text = node.pendingUpdates
            ? `${node.pendingUpdates} pending`
            : 'none pending';
        }
        return (
          <Line
            key={node.node}
            color={node.pendingUpdates === undefined ? 'secondary' : 'primary'}
          >
            {node.node}: {text}
          </Line>
        );
      })}
    </Lines>
  );
}

/** The level of a health, with the status circle. */
export function HealthLevel(props: { level: ProxmoxHealthLevel }) {
  const level = LEVELS[props.level] ?? LEVELS.warning;
  return <HeaderMetadataStatus label={level.label} color={level.color} />;
}

/**
 * The facts of a health as a list: quorum, nodes, high availability and
 * Ceph, and on request the overall level and the pending updates.
 */
export function InstanceHealthFacts(props: {
  health: ProxmoxInstanceHealth;
  /** Whether to list the overall level; a card may show it in its header. */
  overall?: boolean;
  /** Whether to list the pending updates. */
  updates?: boolean;
}) {
  const { health } = props;
  const items: Array<KeyValue | undefined> = [
    props.overall === false
      ? undefined
      : { label: 'Overall', value: <HealthLevel level={health.level} /> },
    { label: 'Quorum', value: quorum(health) },
    { label: 'Nodes', value: nodes(health) },
    { label: 'High availability', value: highAvailability(health) },
    health.ceph ? { label: 'Ceph', value: ceph(health.ceph) } : undefined,
    props.updates === false
      ? undefined
      : { label: 'Updates', value: updates(health) },
  ];
  return <KeyValueList items={items} />;
}

function Health(props: { health: ProxmoxInstanceHealth }) {
  const { health } = props;
  return (
    <Flex direction="column" gap="3">
      <InstanceHealthFacts health={health} />
      {health.warnings.map(warning => (
        <Text key={warning.message} variant="body-medium" color="warning">
          {warning.message}
        </Text>
      ))}
    </Flex>
  );
}

const NEEDS = [proxmoxHealthReadPermission.name];

/**
 * The "Health" card of an instance: quorum and nodes, high availability,
 * Ceph and pending updates. It reads on its own, so that it holds nothing
 * else up and its failure stays its own.
 *
 * @param fetchHealth - must be stable (memoized)
 */
export function InstanceHealthCard(props: {
  fetchHealth: InstanceHealthFetcher;
}) {
  const { fetchHealth } = props;
  const { value, error, denied } = usePolledValue(
    useCallback(async () => fetchHealth(), [fetchHealth]),
    { intervalMs: HISTORY_INTERVAL_MS, needs: NEEDS },
  );
  // What the user may not read is left out, instead of a card that says so.
  if (denied) {
    return null;
  }

  return (
    <EntityInfoCard title="Health">
      {value ? (
        <Health health={value} />
      ) : (
        <Text color="secondary">
          {error
            ? `The health could not be read: ${error.message}`
            : 'Reading health…'}
        </Text>
      )}
    </EntityInfoCard>
  );
}
