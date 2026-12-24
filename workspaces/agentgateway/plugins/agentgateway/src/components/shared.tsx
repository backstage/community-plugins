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

import { ReactNode } from 'react';
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  Cell,
  CellText,
  ColumnConfig,
  Flex,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import {
  AccessRule,
  agentgatewayEntityRef,
  BackendSummary,
  BackendType,
  HealthStatus,
  KubernetesCondition,
  ResourceRef,
} from '@backstage-community/plugin-agentgateway-common';

export const TYPE_LABELS: Record<BackendType, string> = {
  mcp: 'MCP server',
  a2a: 'A2A agent',
  llm: 'LLM provider',
  static: 'Static backend',
  other: 'Backend',
};

const HEALTH: Record<
  HealthStatus,
  { label: string; color: 'success' | 'warning' | 'secondary' }
> = {
  healthy: { label: 'Healthy', color: 'success' },
  degraded: { label: 'Degraded', color: 'warning' },
  unknown: { label: 'Unknown', color: 'secondary' },
};

export function HealthText({ health }: { health: HealthStatus }) {
  const h = HEALTH[health];
  return (
    <Text variant="body-medium" weight="bold" color={h.color}>
      ● {h.label}
    </Text>
  );
}

export const healthLabel = (health: HealthStatus) => HEALTH[health].label;

export const refLabel = (ref: ResourceRef) => `${ref.namespace}/${ref.name}`;

/** Links to the catalog entity created by the catalog module, or plain text. */
export function ResourceLink(props: {
  resourceRef: ResourceRef;
  type: BackendType | 'gateway';
}) {
  const entityRef = agentgatewayEntityRef(props.resourceRef, props.type);
  return entityRef ? (
    <EntityRefLink entityRef={entityRef} title={props.resourceRef.name} />
  ) : (
    <>{props.resourceRef.name}</>
  );
}

export function Section(props: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <Text variant="title-x-small" as="h3">
          {props.title}
        </Text>
      </CardHeader>
      <CardBody>{props.children}</CardBody>
    </Card>
  );
}

export function SimpleTable<T extends { id: string }>(props: {
  columns: ColumnConfig<T>[];
  data: T[];
  emptyText?: string;
}) {
  const { tableProps } = useTable({
    mode: 'complete',
    data: props.data,
    paginationOptions: { pageSize: props.data.length || 1 },
  });
  if (props.data.length === 0) {
    return (
      <Text variant="body-medium" color="secondary">
        {props.emptyText ?? 'None'}
      </Text>
    );
  }
  return (
    <Table
      columnConfig={props.columns}
      {...tableProps}
      pagination={{ type: 'none' }}
    />
  );
}

export const textCell = (title: string, description?: string) => (
  <CellText title={title} description={description} />
);

export const nodeCell = (node: ReactNode) => <Cell>{node}</Cell>;

/** Status conditions, with messages for anything not fully healthy. */
export function Conditions({
  conditions,
}: {
  conditions: KubernetesCondition[];
}) {
  return (
    <SimpleTable
      emptyText="No status reported yet"
      data={conditions.map((c, i) => ({ ...c, id: `${c.type}-${i}` }))}
      columns={[
        {
          id: 'type',
          label: 'Condition',
          isRowHeader: true,
          cell: c => textCell(c.type),
        },
        { id: 'status', label: 'Status', cell: c => textCell(c.status) },
        { id: 'reason', label: 'Reason', cell: c => textCell(c.reason ?? '') },
        {
          id: 'message',
          label: 'Message',
          cell: c => textCell(c.message ?? ''),
        },
      ]}
    />
  );
}

/** Declared authorization rules from the policies attached to a backend. */
export function AccessRules({ backend }: { backend: BackendSummary }) {
  const rules = backend.accessRules;
  const multiTarget = (backend.mcp?.targets.length ?? 0) > 1;
  return (
    <Flex direction="column" gap="3">
      <Alert
        status="info"
        title="Declared access, not verified per caller"
        description={`These rules come from the attached AgentgatewayPolicies. Whether a caller can use a tool depends on evaluating the expressions against that caller's identity.${
          multiTarget
            ? ' Clients see tools as <target>_<tool>; rules match the original tool name.'
            : ''
        }`}
      />
      {rules.length === 0 ? (
        <Text variant="body-medium" color="secondary">
          {backend.type === 'mcp'
            ? 'No authorization rules: every tool is available to every caller that can reach the route.'
            : 'No authorization rules attached.'}
        </Text>
      ) : (
        rules.map((rule, i) => <RuleView key={i} rule={rule} />)
      )}
    </Flex>
  );
}

function RuleView({ rule }: { rule: AccessRule }) {
  return (
    <Flex direction="column" gap="1">
      <Text variant="body-medium" weight="bold">
        {rule.action} · {rule.scope === 'mcp' ? 'MCP tools' : 'HTTP requests'} ·
        policy {refLabel(rule.policy)}
      </Text>
      {rule.scope === 'mcp' && (
        <Text variant="body-medium">
          Tools named in this rule:{' '}
          {rule.referencedTools.length
            ? rule.referencedTools.join(', ')
            : 'none by literal name (dynamic expressions only)'}
        </Text>
      )}
      {rule.expressions.length ? (
        <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
          {rule.expressions.join('\n')}
        </pre>
      ) : (
        <Text variant="body-small" color="secondary">
          Expressions hidden: viewing them requires the agentgateway.policy.read
          permission.
        </Text>
      )}
    </Flex>
  );
}
