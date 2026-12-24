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

import { Alert, Flex, Text } from '@backstage/ui';
import {
  BackendSummary,
  GatewaySummary,
  McpTargetSummary,
} from '@backstage-community/plugin-agentgateway-common';
import {
  AccessRules,
  Conditions,
  HealthText,
  nodeCell,
  refLabel,
  ResourceLink,
  Section,
  SimpleTable,
  textCell,
  TYPE_LABELS,
} from './shared';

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
              <Flex gap="2">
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
    return 'Not resolved (selects Services in other namespaces)';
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
      <Text variant="body-small" color="secondary">
        Failure mode: {mcp.failureMode}
      </Text>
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

/** Full view of one AgentgatewayBackend. */
export function BackendDetails({ backend }: { backend: BackendSummary }) {
  return (
    <Flex direction="column" gap="4">
      <Flex gap="4" align="center">
        <HealthText health={backend.health} />
        <Text variant="body-medium">
          {TYPE_LABELS[backend.type]} · {refLabel(backend.ref)} · cluster{' '}
          {backend.ref.cluster}
        </Text>
      </Flex>
      {backend.health === 'degraded' && (
        <Alert
          status="warning"
          title="Not fully applied by agentgateway"
          description={backend.conditions
            .map(c => c.message)
            .filter(Boolean)
            .join(' · ')}
        />
      )}
      {backend.a2a && (
        <Section title="Agent endpoint">
          <Text variant="body-medium">
            {backend.a2a.host}:{backend.a2a.port}
          </Text>
        </Section>
      )}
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
      <Section title="Routes">
        <Routes backend={backend} />
      </Section>
      <Section title="Access">
        <AccessRules backend={backend} />
      </Section>
      <Section title="Status conditions">
        <Conditions conditions={backend.conditions} />
      </Section>
    </Flex>
  );
}

/** View of a Gateway and the backends routed through it. */
export function GatewayDetails(props: {
  gateway: GatewaySummary;
  backends: BackendSummary[];
}) {
  const { gateway } = props;
  const key = refLabel(gateway.ref);
  const routed = props.backends.filter(b =>
    b.routes.some(r =>
      r.gateways.some(
        g => refLabel(g) === key && g.cluster === gateway.ref.cluster,
      ),
    ),
  );
  return (
    <Flex direction="column" gap="4">
      <Flex gap="4" align="center">
        <HealthText health={gateway.health} />
        <Text variant="body-medium">
          Gateway · {key} · cluster {gateway.ref.cluster} · addresses{' '}
          {gateway.addresses.join(', ') || 'none'}
        </Text>
      </Flex>
      <Section title="Listeners">
        <SimpleTable
          data={gateway.listeners.map(l => ({ ...l, id: l.name }))}
          columns={[
            {
              id: 'name',
              label: 'Listener',
              isRowHeader: true,
              cell: l => textCell(l.name),
            },
            {
              id: 'proto',
              label: 'Protocol',
              cell: l => textCell(`${l.protocol} :${l.port}`),
            },
            {
              id: 'host',
              label: 'Hostname',
              cell: l => textCell(l.hostname ?? 'any'),
            },
          ]}
        />
      </Section>
      <Section title={`Routed backends (${routed.length})`}>
        <BackendTable backends={routed} />
      </Section>
      <Section title="Status conditions">
        <Conditions conditions={gateway.conditions} />
      </Section>
    </Flex>
  );
}

/** Table of backends with links to their catalog entities. */
export function BackendTable({ backends }: { backends: BackendSummary[] }) {
  return (
    <SimpleTable
      emptyText="None found"
      data={backends.map(b => ({
        ...b,
        id: `${b.ref.cluster}/${refLabel(b.ref)}`,
      }))}
      columns={[
        {
          id: 'name',
          label: 'Name',
          isRowHeader: true,
          cell: b =>
            nodeCell(<ResourceLink resourceRef={b.ref} type={b.type} />),
        },
        {
          id: 'type',
          label: 'Type',
          cell: b => textCell(TYPE_LABELS[b.type]),
        },
        {
          id: 'health',
          label: 'Health',
          cell: b => nodeCell(<HealthText health={b.health} />),
        },
        {
          id: 'routes',
          label: 'Paths',
          cell: b =>
            textCell(b.routes.flatMap(r => r.paths).join(', ') || 'not routed'),
        },
        {
          id: 'access',
          label: 'Access rules',
          cell: b =>
            textCell(
              b.accessRules.length ? `${b.accessRules.length} rule(s)` : 'none',
              b.accessRules.flatMap(r => r.referencedTools).join(', ') ||
                undefined,
            ),
        },
        { id: 'owner', label: 'Owner', cell: b => textCell(b.owner ?? '') },
        {
          id: 'location',
          label: 'Location',
          cell: b => textCell(refLabel(b.ref), `cluster ${b.ref.cluster}`),
        },
      ]}
    />
  );
}
