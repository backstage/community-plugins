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

import { useMemo, useState } from 'react';
import {
  DependencyGraph,
  DependencyGraphTypes,
} from '@backstage/core-components';
import { Flex, Switch, Text } from '@backstage/ui';
import {
  BackendSummary,
  BackendType,
  GatewaySummary,
  HealthStatus,
  ResourceRef,
  stringifyResourceRef,
} from '@backstage-community/plugin-agentgateway-common';
import {
  healthLabel,
  ResourceLink,
  StatusIcon,
  TYPE_LABELS,
  TypeIcon,
} from './shared';
import styles from './styles.module.css';

const NODE_WIDTH = 230;
const NODE_HEIGHT = 56;

interface MapNode {
  title: string;
  subtitle: string;
  type: BackendType | 'gateway' | 'upstream';
  /** Links to the catalog entity. */
  resourceRef?: ResourceRef;
  health?: HealthStatus;
  current?: boolean;
}

interface Upstream {
  id: string;
  title: string;
  subtitle: string;
}

/** What a backend forwards to: MCP targets, models or an agent. */
function upstreamsOf(b: BackendSummary): Upstream[] {
  const targets = (b.mcp?.targets ?? []).flatMap((t): Upstream[] => {
    if (t.type === 'static') {
      return [
        { id: t.name, title: t.name, subtitle: t.host ?? 'static target' },
      ];
    }
    if (t.services?.length) {
      return t.services.map(s => ({
        id: `${t.name}/${s.namespace}/${s.name}`,
        title: s.name,
        subtitle: `Service · ${s.namespace}`,
      }));
    }
    return [
      {
        id: t.name,
        title: t.name,
        subtitle: t.services ? 'No matching Services' : 'Services not resolved',
      },
    ];
  });
  const models = (b.llm?.providers ?? []).map((p, i) => ({
    id: `${i}`,
    title: p.model ?? p.name ?? p.provider,
    subtitle: p.provider,
  }));
  const agent = b.a2a
    ? [{ id: 'a2a', title: b.a2a.host, subtitle: `Agent · port ${b.a2a.port}` }]
    : [];
  return [...targets, ...models, ...agent];
}

/** Nodes and edges for gateways, the backends they route to, and upstreams. */
export function trafficGraph(options: {
  /** Known gateways, for their health. */
  gateways: GatewaySummary[];
  backends: BackendSummary[];
  /** Also include gateways that none of the backends use. */
  allGateways?: boolean;
  /** Without them, backends show their number of upstreams instead. */
  showUpstreams: boolean;
  current?: ResourceRef;
}) {
  const { gateways, backends, current, showUpstreams } = options;
  const nodes: DependencyGraphTypes.DependencyNode<MapNode>[] = [];
  const edges: DependencyGraphTypes.DependencyEdge<{ label: string }>[] = [];
  const currentKey = current && stringifyResourceRef(current);

  const gatewayId = (ref: ResourceRef) =>
    `gateway:${stringifyResourceRef(ref)}`;
  const healthById = new Map(gateways.map(g => [gatewayId(g.ref), g.health]));
  const added = new Set<string>();
  const addGateway = (ref: ResourceRef) => {
    const id = gatewayId(ref);
    if (!added.has(id)) {
      added.add(id);
      nodes.push({
        id,
        title: ref.name,
        subtitle: `Gateway · ${ref.namespace}`,
        type: 'gateway',
        resourceRef: ref,
        health: healthById.get(id),
        current: stringifyResourceRef(ref) === currentKey,
      });
    }
    return id;
  };
  if (options.allGateways) {
    gateways.forEach(g => addGateway(g.ref));
  }

  for (const b of backends) {
    const key = stringifyResourceRef(b.ref);
    const id = `backend:${key}`;
    const upstreams = upstreamsOf(b);
    nodes.push({
      id,
      title: b.ref.name,
      subtitle: showUpstreams
        ? `${TYPE_LABELS[b.type]} · ${b.ref.namespace}`
        : `${b.ref.namespace} · ${upstreams.length} upstream${
            upstreams.length === 1 ? '' : 's'
          }`,
      type: b.type,
      resourceRef: b.ref,
      health: b.health,
      current: key === currentKey,
    });

    const paths = new Map<string, Set<string>>();
    for (const route of b.routes) {
      for (const g of route.gateways) {
        const from = addGateway(g);
        const list = paths.get(from) ?? new Set<string>();
        route.paths.forEach(p => list.add(p));
        paths.set(from, list);
      }
    }
    for (const [from, list] of paths) {
      const [first, ...rest] = list;
      edges.push({
        from,
        to: id,
        label: rest.length ? `${first} +${rest.length}` : first,
      });
    }

    if (showUpstreams) {
      for (const { id: name, title, subtitle } of upstreams) {
        const to = `upstream:${key}:${name}`;
        nodes.push({ id: to, title, subtitle, type: 'upstream' });
        edges.push({ from: id, to, label: '' });
      }
    }
  }
  return { nodes, edges };
}

function Node({ node }: DependencyGraphTypes.RenderNodeProps<MapNode>) {
  return (
    <foreignObject width={NODE_WIDTH} height={NODE_HEIGHT}>
      <div className={`${styles.node} ${node.current ? styles.current : ''}`}>
        <TypeIcon type={node.type} />
        <div className={styles.nodeText}>
          <div className={styles.nodeTitle} title={node.title}>
            {node.resourceRef && node.type !== 'upstream' && !node.current ? (
              <ResourceLink resourceRef={node.resourceRef} type={node.type} />
            ) : (
              node.title
            )}
          </div>
          <div className={styles.nodeSubtitle} title={node.subtitle}>
            {node.subtitle}
          </div>
        </div>
        {node.health && node.type !== 'upstream' && (
          <StatusIcon
            health={node.health}
            label={healthLabel(node.health, node.type)}
          />
        )}
      </div>
    </foreignObject>
  );
}

/** Larger maps start without upstreams, and never draw more backends. */
const COLLAPSE_ABOVE = 12;
const MAX_BACKENDS = 50;

/** Degraded backends first, so they are never the ones left out. */
const degradedFirst = (backends: BackendSummary[]) => [
  ...backends.filter(b => b.health === 'degraded'),
  ...backends.filter(b => b.health !== 'degraded'),
];

/** How requests flow from gateways through backends to their upstreams. */
export function TrafficMap(props: {
  gateways?: GatewaySummary[];
  backends: BackendSummary[];
  allGateways?: boolean;
  /** Highlighted, and not linked, because its page is already open. */
  current?: ResourceRef;
}) {
  const { gateways, backends, allGateways, current } = props;
  const isLarge = backends.length > COLLAPSE_ABOVE;
  const isCapped = backends.length > MAX_BACKENDS;
  // Undefined until the user chooses.
  const [expanded, setExpanded] = useState<boolean>();
  const showUpstreams = expanded ?? !isLarge;

  const { nodes, edges } = useMemo(
    () =>
      trafficGraph({
        gateways: gateways ?? [],
        backends: isCapped
          ? degradedFirst(backends).slice(0, MAX_BACKENDS)
          : backends,
        allGateways: allGateways && !isCapped,
        showUpstreams,
        current,
      }),
    [gateways, backends, allGateways, isCapped, showUpstreams, current],
  );
  return (
    <Flex direction="column" gap="3">
      {isLarge && (
        <Flex align="center" gap="3">
          <Switch
            label="Show upstreams"
            isSelected={showUpstreams}
            onChange={setExpanded}
          />
          {isCapped && (
            <Text variant="body-small" color="secondary">
              Showing {MAX_BACKENDS} of {backends.length} backends, degraded
              first. Search or filter to narrow the map.
            </Text>
          )}
        </Flex>
      )}
      <div className={styles.map}>
        <div className={styles.mapContent}>
          <DependencyGraph
            aria-label="Traffic map"
            nodes={nodes}
            edges={edges}
            renderNode={p => <Node {...p} />}
            renderLabel={({ edge }) => (
              <text className={styles.edgeLabel} textAnchor="middle">
                {edge.label}
              </text>
            )}
            direction={DependencyGraphTypes.Direction.LEFT_RIGHT}
            labelPosition={DependencyGraphTypes.LabelPosition.CENTER}
            nodeMargin={16}
            rankMargin={110}
            // Leaves room for the full screen button.
            paddingX={48}
            paddingY={8}
            zoom="enable-on-click"
            showArrowHeads
          />
        </div>
      </div>
    </Flex>
  );
}
