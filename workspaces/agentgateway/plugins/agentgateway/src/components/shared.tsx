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

import { Fragment, ReactElement, ReactNode } from 'react';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  Cell,
  CellText,
  ColumnConfig,
  Flex,
  Link,
  SortDescriptor,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import {
  RiArrowLeftLine,
  RiBox3Line,
  RiBrainLine,
  RiCheckboxCircleFill,
  RiCloudLine,
  RiErrorWarningFill,
  RiQuestionFill,
  RiRobot2Line,
  RiRouteLine,
  RiServerLine,
  RiToolsLine,
} from '@remixicon/react';
import { parseEntityRef } from '@backstage/catalog-model';
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import {
  AccessRule,
  agentgatewayEntityRef,
  BackendSummary,
  BackendType,
  HealthStatus,
  healthFromConditions,
  KubernetesCondition,
  ResourceRef,
  ResourceSummary,
} from '@backstage-community/plugin-agentgateway-common';
import { rootRouteRef } from '../routes';
import styles from './styles.module.css';

export const TYPE_LABELS: Record<BackendType, string> = {
  mcp: 'MCP server',
  a2a: 'A2A agent',
  llm: 'LLM provider',
  static: 'Static backend',
  other: 'Backend',
};

const TYPE_ICONS = {
  mcp: RiToolsLine,
  a2a: RiRobot2Line,
  llm: RiBrainLine,
  static: RiCloudLine,
  other: RiBox3Line,
  gateway: RiRouteLine,
  upstream: RiServerLine,
};

export function TypeIcon({ type }: { type: keyof typeof TYPE_ICONS }) {
  const Icon = TYPE_ICONS[type];
  return (
    <span className={styles.typeIcon} aria-hidden>
      <Icon size={18} />
    </span>
  );
}

const HEALTH: Record<HealthStatus, { label: string; icon: typeof RiBox3Line }> =
  {
    healthy: { label: 'Healthy', icon: RiCheckboxCircleFill },
    degraded: { label: 'Degraded', icon: RiErrorWarningFill },
    unknown: { label: 'Unknown', icon: RiQuestionFill },
  };

/**
 * A gateway's health includes its proxy pods. A backend's only says that the
 * controller accepted its configuration, so it is not called healthy.
 */
export function healthLabel(
  health: HealthStatus,
  type: BackendType | 'gateway',
): string {
  return health === 'healthy' && type !== 'gateway'
    ? 'Accepted'
    : HEALTH[health].label;
}

export function StatusIcon(props: { health: HealthStatus; label: string }) {
  const { health, label } = props;
  const { icon: Icon } = HEALTH[health];
  return (
    <Icon size={18} className={styles[health]} role="img" aria-label={label} />
  );
}

export function HealthText(props: {
  health: HealthStatus;
  type: BackendType | 'gateway';
}) {
  const { health, type } = props;
  const { icon: Icon } = HEALTH[health];
  return (
    <span className={styles.status}>
      <Icon size={18} className={styles[health]} aria-hidden />
      {healthLabel(health, type)}
    </span>
  );
}

/** Messages of the conditions that make a resource degraded. */
export function degradedReason(summary: ResourceSummary): string | undefined {
  if (summary.health !== 'degraded') return undefined;
  const messages = summary.conditions
    .filter(c => healthFromConditions([c]) === 'degraded')
    .map(c => c.message)
    .filter(Boolean);
  return [...new Set(messages)].join(' · ') || undefined;
}

/** Health with the reason below it when degraded. */
export function HealthCell(props: {
  summary: ResourceSummary;
  type: BackendType | 'gateway';
}) {
  const { summary, type } = props;
  const reason = degradedReason(summary);
  return (
    <Cell>
      <HealthText health={summary.health} type={type} />
      {reason && (
        <Text
          variant="body-small"
          color="secondary"
          className={styles.reason}
          title={reason}
        >
          {reason}
        </Text>
      )}
    </Cell>
  );
}

/** Icon, catalog link and location of a backend or gateway. */
export function ResourceCell(props: {
  summary: ResourceSummary;
  type: BackendType | 'gateway';
}) {
  const { ref } = props.summary;
  return (
    <Cell>
      <Flex align="center" gap="3">
        <TypeIcon type={props.type} />
        <div>
          <ResourceLink resourceRef={ref} type={props.type} />
          <Text as="div" variant="body-small" color="secondary">
            {ref.namespace} · cluster {ref.cluster}
          </Text>
        </div>
      </Flex>
    </Cell>
  );
}

/** Links to the owner, or shows it as text if it is not a valid reference. */
export function OwnerLink({ owner }: { owner?: string }) {
  if (!owner) {
    return <Text color="secondary">Not set</Text>;
  }
  try {
    const ref = parseEntityRef(owner, {
      defaultKind: 'group',
      defaultNamespace: 'default',
    });
    return <EntityRefLink entityRef={ref} defaultKind="group" />;
  } catch {
    return <>{owner}</>;
  }
}

/** Keeps table rows compact. The entity page shows everything. */
export const MAX_CELL_BADGES = 4;

export function Badges(props: {
  items: string[];
  icon?: ReactElement;
  max?: number;
}) {
  const items = [...new Set(props.items)];
  // Never hides a single item, since "+1 more" takes as much space.
  const shown =
    props.max && items.length > props.max + 1
      ? items.slice(0, props.max)
      : items;
  const hidden = items.slice(shown.length);
  return (
    <Flex gap="1" style={{ flexWrap: 'wrap' }}>
      {shown.map(item => (
        <Badge
          key={item}
          size="small"
          icon={props.icon}
          className={styles.badge}
        >
          {item}
        </Badge>
      ))}
      {hidden.length > 0 && (
        <Text variant="body-small" color="secondary" title={hidden.join('\n')}>
          +{hidden.length} more
        </Text>
      )}
    </Flex>
  );
}

/** Labels and values, for summaries. Rows without a value are left out. */
export function Facts({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className={styles.facts}>
      {rows
        .filter(
          ([, value]) => value !== undefined && value !== '' && value !== false,
        )
        .map(([label, value]) => (
          <Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
    </dl>
  );
}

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

/** Links to the overview page. The catalog owns the header of entity pages. */
export function BackToOverview() {
  // Not available if the overview page is disabled.
  const overviewLink = useRouteRef(rootRouteRef);
  if (!overviewLink) return null;
  return (
    <Link
      href={overviewLink()}
      color="secondary"
      variant="body-small"
      standalone
    >
      <Flex align="center" gap="2">
        <RiArrowLeftLine size={16} aria-hidden />
        Back to agentgateway
      </Flex>
    </Link>
  );
}

export function Section(props: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <Flex align="center" justify="between" gap="2">
          <Text variant="title-x-small" as="h3">
            {props.title}
          </Text>
          {props.action}
        </Flex>
      </CardHeader>
      <CardBody>{props.children}</CardBody>
    </Card>
  );
}

const PAGE_SIZE = 20;

/** Below this, cells are hard to read, so the table scrolls sideways instead. */
const MIN_COLUMN_WIDTH = 140;

export function SimpleTable<T extends { id: string }>(props: {
  columns: ColumnConfig<T>[];
  data: T[];
  emptyText?: string;
  sortFn?: (data: T[], sort: SortDescriptor) => T[];
}) {
  const paginated = props.data.length > PAGE_SIZE;
  const { tableProps } = useTable({
    mode: 'complete',
    data: props.data,
    sortFn: props.sortFn,
    paginationOptions: paginated ? { pageSize: PAGE_SIZE } : { type: 'none' },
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
      className={styles.table}
      columnConfig={props.columns.map(c => ({
        minWidth: MIN_COLUMN_WIDTH,
        ...c,
      }))}
      {...tableProps}
    />
  );
}

export const textCell = (title: string, description?: string) => (
  <CellText title={title} description={description} />
);

export const nodeCell = (node: ReactNode) => <Cell>{node}</Cell>;

/** Status conditions with their messages. */
export function Conditions({
  conditions,
}: {
  conditions: KubernetesCondition[];
}) {
  if (conditions.length === 0) {
    return (
      <Text variant="body-medium" color="secondary">
        No status reported yet
      </Text>
    );
  }
  return (
    <Flex direction="column" gap="3">
      {conditions.map((c, i) => {
        const degraded = healthFromConditions([c]) === 'degraded';
        const ok = c.status === 'True' && !degraded;
        return (
          <Flex key={`${c.type}-${i}`} gap="2" align="start">
            <StatusIcon
              health={(degraded && 'degraded') || (ok ? 'healthy' : 'unknown')}
              label={(degraded && 'Problem') || (ok ? 'OK' : 'Unknown')}
            />
            <div>
              <Text as="div" variant="body-medium" weight="bold">
                {c.type}
              </Text>
              <Text as="div" variant="body-small" color="secondary">
                {c.message || c.reason || c.status}
              </Text>
            </div>
          </Flex>
        );
      })}
    </Flex>
  );
}

/** Declared authorization rules from the policies attached to a backend. */
export function AccessRules({ backend }: { backend: BackendSummary }) {
  const rules = backend.accessRules;
  const multiTarget = (backend.mcp?.targets.length ?? 0) > 1;
  if (rules.length === 0) {
    return (
      <Text variant="body-medium" color="secondary">
        {backend.type === 'mcp'
          ? 'No authorization rules: every tool is available to every caller that can reach the route.'
          : 'No authorization rules attached.'}
      </Text>
    );
  }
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
      {rules.map((rule, index) => (
        <RuleView key={index} rule={rule} />
      ))}
    </Flex>
  );
}

const ACTION_STYLES: Record<string, string> = {
  Allow: styles.positive,
  Deny: styles.negative,
  Require: styles.info,
};

function RuleView({ rule }: { rule: AccessRule }) {
  return (
    <div className={styles.rule}>
      <Flex direction="column" gap="2">
        <Flex align="center" gap="2">
          <span
            className={`${styles.pill} ${
              ACTION_STYLES[rule.action] ?? styles.info
            }`}
          >
            {rule.action}
          </span>
          <Text variant="body-medium" weight="bold">
            {rule.scope === 'mcp' ? 'MCP tools' : 'HTTP requests'}
          </Text>
          <Text variant="body-small" color="secondary">
            policy {refLabel(rule.policy)}
          </Text>
        </Flex>
        {rule.scope === 'mcp' && (
          <Flex align="center" gap="2" style={{ flexWrap: 'wrap' }}>
            <Text variant="body-small" color="secondary">
              Tools named in this rule:
            </Text>
            {rule.referencedTools.length ? (
              <Badges
                items={rule.referencedTools}
                icon={<RiToolsLine size={12} />}
              />
            ) : (
              <Text variant="body-small">
                none by literal name (dynamic expressions only)
              </Text>
            )}
          </Flex>
        )}
        {rule.expressions.length ? (
          <pre className={styles.code}>{rule.expressions.join('\n')}</pre>
        ) : (
          <Text variant="body-small" color="secondary">
            Expressions hidden: viewing them requires the
            agentgateway.policy.read permission.
          </Text>
        )}
      </Flex>
    </div>
  );
}
