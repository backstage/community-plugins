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

import { ReactNode, useMemo } from 'react';
import { Alert, Flex, Text } from '@backstage/ui';
import { RiToolsLine } from '@remixicon/react';
import {
  BackendSummary,
  GatewaySummary,
  McpTargetSummary,
  ResourceRef,
  ResourceSummary,
  stringifyResourceRef,
} from '@backstage-community/plugin-agentgateway-common';
import {
  AccessRules,
  Badges,
  Conditions,
  degradedReason,
  Facts,
  HealthCell,
  HealthText,
  MAX_CELL_BADGES,
  nodeCell,
  OwnerLink,
  refLabel,
  ResourceCell,
  ResourceLink,
  Section,
  SimpleTable,
  textCell,
  TYPE_LABELS,
} from './shared';
import styles from './styles.module.css';
import { TrafficMap } from './TrafficMap';

function Routes({ backend }: { backend: BackendSummary }) {
  return (
    <SimpleTable
      emptyText="Not routed through any agentgateway Gateway, so clients cannot reach it."
      data={backend.routes.map(r => ({ ...r, id: refLabel(r.route) }))}
      columns={[
        {
          id: 'route',
          label: 'HTTPRoute',
          isRowHeader: true,
          cell: r => textCell(refLabel(r.route)),
        },
        {
          id: 'paths',
          label: 'Paths',
          cell: r =>
            textCell(
              r.paths.join(', '),
              r.hostnames.length ? r.hostnames.join(', ') : 'any host',
            ),
        },
        {
          id: 'gateways',
          label: 'Gateways',
          cell: r =>
            nodeCell(
              <Flex gap="2" style={{ flexWrap: 'wrap' }}>
                {r.gateways.map(g => (
                  <ResourceLink
                    key={refLabel(g)}
                    resourceRef={g}
                    type="gateway"
                  />
                ))}
              </Flex>,
            ),
        },
      ]}
    />
  );
}

function selectorTargetText(t: McpTargetSummary) {
  if (t.services === undefined) {
    return 'Not resolved: namespace labels could not be read';
  }
  return t.services.length
    ? t.services.map(svc => svc.name).join(', ')
    : 'No matching Services';
}

function McpTargets({ backend }: { backend: BackendSummary }) {
  const mcp = backend.mcp!;
  return (
    <Flex direction="column" gap="3">
      {mcp.failureMode === 'FailClosed' && mcp.targets.length > 1 && (
        <Alert
          status="warning"
          title="Failure mode: FailClosed"
          description="If any one target is unavailable, every MCP session on this backend fails. Set spec.mcp.failureMode to FailOpen to skip unavailable targets."
        />
      )}
      <SimpleTable
        data={mcp.targets.map(t => ({ ...t, id: t.name }))}
        columns={[
          {
            id: 'name',
            label: 'Target',
            isRowHeader: true,
            cell: t => textCell(t.name, t.type),
          },
          {
            id: 'endpoint',
            label: 'Endpoint',
            cell: t =>
              t.type === 'static'
                ? textCell(`${t.host}:${t.port}${t.path ?? ''}`)
                : textCell(selectorTargetText(t), t.selector),
          },
          {
            id: 'protocol',
            label: 'Transport',
            cell: t => textCell(t.protocol ?? 'StreamableHTTP'),
          },
        ]}
      />
    </Flex>
  );
}

function LlmProviders({ backend }: { backend: BackendSummary }) {
  return (
    <SimpleTable
      data={(backend.llm?.providers ?? []).map((p, i) => ({
        ...p,
        id: `${p.provider}-${i}`,
      }))}
      columns={[
        {
          id: 'provider',
          label: 'Provider',
          isRowHeader: true,
          cell: p => textCell(p.provider, p.name),
        },
        { id: 'model', label: 'Model', cell: p => textCell(p.model ?? '') },
        {
          id: 'priority',
          label: 'Priority group',
          cell: p =>
            textCell(p.priorityGroup === undefined ? '' : `${p.priorityGroup}`),
        },
      ]}
    />
  );
}

function DegradedAlert({ summary }: { summary: ResourceSummary }) {
  const reason = degradedReason(summary);
  return reason ? (
    <Alert
      status="warning"
      title="Not fully applied by agentgateway"
      description={reason}
    />
  ) : null;
}

/** Facts shared by backends and gateways. */
const commonFacts = (summary: ResourceSummary): Array<[string, ReactNode]> => [
  ['Namespace', summary.ref.namespace],
  ['Cluster', summary.ref.cluster],
  ['Owner', <OwnerLink owner={summary.owner} />],
  [
    'Created',
    summary.createdAt && new Date(summary.createdAt).toLocaleDateString(),
  ],
];

/** Full view of one AgentgatewayBackend. */
export function BackendDetails({ backend }: { backend: BackendSummary }) {
  const backends = useMemo(() => [backend], [backend]);
  return (
    <div className={styles.columns}>
      <Flex direction="column" gap="4">
        <DegradedAlert summary={backend} />
        <Section title="Traffic path">
          <TrafficMap backends={backends} current={backend.ref} />
        </Section>
        {backend.mcp && (
          <Section title="MCP targets">
            <McpTargets backend={backend} />
          </Section>
        )}
        {backend.llm && (
          <Section title="LLM providers">
            <LlmProviders backend={backend} />
          </Section>
        )}
        <Section title="Declared access">
          <AccessRules backend={backend} />
        </Section>
        <Section title="Routes">
          <Routes backend={backend} />
        </Section>
      </Flex>
      <Flex direction="column" gap="4">
        <Section title="Summary">
          <Facts
            rows={[
              [
                'Status',
                <>
                  <HealthText health={backend.health} type={backend.type} />
                  <Text as="div" variant="body-small" color="secondary">
                    Configuration only. Upstreams are not checked.
                  </Text>
                </>,
              ],
              ['Type', TYPE_LABELS[backend.type]],
              ['Description', backend.description],
              [
                'Agent endpoint',
                backend.a2a && `${backend.a2a.host}:${backend.a2a.port}`,
              ],
              ['Failure mode', backend.mcp?.failureMode],
              [
                'Policies',
                backend.policies.map(refLabel).join(', ') || 'None attached',
              ],
              ...commonFacts(backend),
            ]}
          />
        </Section>
        <Section title="Status conditions">
          <Conditions conditions={backend.conditions} />
        </Section>
      </Flex>
    </div>
  );
}

/** Backends with a route through the given gateway. */
export const routedThrough = (
  gateway: ResourceRef,
  backends: BackendSummary[],
) =>
  backends.filter(b =>
    b.routes.some(r =>
      r.gateways.some(
        g => stringifyResourceRef(g) === stringifyResourceRef(gateway),
      ),
    ),
  );

/** View of a Gateway and the backends routed through it. */
export function GatewayDetails(props: {
  gateway: GatewaySummary;
  backends: BackendSummary[];
}) {
  const { gateway } = props;
  const gateways = useMemo(() => [gateway], [gateway]);
  const routed = useMemo(
    () => routedThrough(gateway.ref, props.backends),
    [gateway, props.backends],
  );
  return (
    <div className={styles.columns}>
      <Flex direction="column" gap="4">
        <DegradedAlert summary={gateway} />
        <Section title="Traffic map">
          <TrafficMap
            gateways={gateways}
            allGateways
            backends={routed}
            current={gateway.ref}
          />
        </Section>
        <Section title={`Routed backends (${routed.length})`}>
          <BackendTable backends={routed} />
        </Section>
      </Flex>
      <Flex direction="column" gap="4">
        <Section title="Summary">
          <Facts
            rows={[
              ['Status', <HealthText health={gateway.health} type="gateway" />],
              ['Addresses', gateway.addresses.join(', ') || 'None'],
              [
                'Listeners',
                <Badges
                  items={gateway.listeners.map(
                    l =>
                      `${l.name} · ${l.protocol} :${l.port}${
                        l.hostname ? ` · ${l.hostname}` : ''
                      }`,
                  )}
                />,
              ],
              ['Gateway class', gateway.gatewayClassName],
              ...commonFacts(gateway),
            ]}
          />
        </Section>
        <Section title="Status conditions">
          <Conditions conditions={gateway.conditions} />
        </Section>
      </Flex>
    </div>
  );
}

const sortValue = (b: BackendSummary, column: unknown) => {
  switch (column) {
    case 'type':
      return TYPE_LABELS[b.type];
    case 'health':
      return b.health;
    case 'owner':
      return b.owner ?? '';
    default:
      return b.ref.name;
  }
};

/** Sortable table of backends with links to their catalog entities. */
export function BackendTable(props: {
  backends: BackendSummary[];
  emptyText?: string;
}) {
  const { backends } = props;
  const data = useMemo(
    () => backends.map(b => ({ ...b, id: stringifyResourceRef(b.ref) })),
    [backends],
  );
  return (
    <SimpleTable
      emptyText={props.emptyText ?? 'None found'}
      data={data}
      sortFn={(items, { column, direction }) =>
        [...items].sort(
          (x, y) =>
            sortValue(x, column).localeCompare(sortValue(y, column)) *
            (direction === 'descending' ? -1 : 1),
        )
      }
      columns={[
        {
          id: 'name',
          label: 'Name',
          isRowHeader: true,
          isSortable: true,
          cell: b => <ResourceCell summary={b} type={b.type} />,
          defaultWidth: '2fr',
          minWidth: 200,
        },
        {
          id: 'type',
          label: 'Type',
          isSortable: true,
          cell: b => textCell(TYPE_LABELS[b.type]),
        },
        {
          id: 'health',
          label: 'Status',
          isSortable: true,
          cell: b => <HealthCell summary={b} type={b.type} />,
        },
        {
          id: 'routes',
          label: 'Paths',
          cell: b => {
            const paths = b.routes.flatMap(r => r.paths);
            return paths.length
              ? nodeCell(<Badges items={paths} max={MAX_CELL_BADGES} />)
              : textCell('Not routed');
          },
        },
        {
          id: 'access',
          label: 'Access rules',
          cell: b => {
            const tools = b.accessRules.flatMap(r => r.referencedTools);
            const count = b.accessRules.length;
            if (!count) return textCell('None');
            return tools.length
              ? nodeCell(
                  <Badges
                    items={tools}
                    max={MAX_CELL_BADGES}
                    icon={<RiToolsLine size={12} />}
                  />,
                )
              : textCell(count === 1 ? '1 rule' : `${count} rules`);
          },
        },
        {
          id: 'owner',
          label: 'Owner',
          isSortable: true,
          cell: b => nodeCell(<OwnerLink owner={b.owner} />),
        },
      ]}
    />
  );
}
