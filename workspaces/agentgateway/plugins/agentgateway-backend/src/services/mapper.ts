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
  AccessRule,
  AGENTGATEWAY_API_GROUP,
  AGENTGATEWAY_CONTROLLER_NAME,
  AgentgatewayBackendResource,
  AgentgatewayPolicyResource,
  AuthorizationSpec,
  BackendSummary,
  BackendType,
  DeploymentResource,
  DESCRIPTION_KEY,
  extractReferencedTools,
  GATEWAY_API_GROUP,
  GATEWAY_NAME_LABEL,
  GatewayResource,
  GatewaySummary,
  healthFromConditions,
  KubernetesCondition,
  KubernetesObject,
  LabelSelector,
  LlmProviderSpec,
  LlmProviderSummary,
  MCP_APP_PROTOCOLS,
  McpTargetSummary,
  OWNER_KEY,
  PolicySummary,
  ResourceRef,
  ResourceSummary,
  RouteBinding,
  ServiceResource,
} from '@backstage-community/plugin-agentgateway-common';
import { ClusterState } from './KubernetesFetcher';

export interface ClusterSnapshot {
  gateways: GatewaySummary[];
  backends: BackendSummary[];
  policies: PolicySummary[];
}

const key = (namespace: string, name: string) => `${namespace}/${name}`;

function summarize(
  cluster: string,
  obj: KubernetesObject<unknown, { conditions?: any[] } | undefined>,
  conditions = obj.status?.conditions ?? [],
): ResourceSummary {
  const { metadata } = obj;
  return {
    ref: {
      cluster,
      namespace: metadata.namespace ?? 'default',
      name: metadata.name,
    },
    owner: metadata.annotations?.[OWNER_KEY] ?? metadata.labels?.[OWNER_KEY],
    description: metadata.annotations?.[DESCRIPTION_KEY],
    labels: metadata.labels ?? {},
    health: healthFromConditions(conditions),
    conditions,
    createdAt: metadata.creationTimestamp,
  };
}

/**
 * Gateway conditions plus a synthesized `ProxyReady` condition from the
 * Gateway's proxy Deployment, because a Programmed Gateway can still have no
 * ready proxy pods.
 */
function gatewayConditions(
  g: GatewayResource,
  deployments: DeploymentResource[] | undefined,
): KubernetesCondition[] {
  const conditions = g.status?.conditions ?? [];
  const namespace = g.metadata.namespace ?? 'default';
  const deployment = deployments?.find(
    d =>
      (d.metadata.namespace ?? 'default') === namespace &&
      d.metadata.labels?.[GATEWAY_NAME_LABEL] === g.metadata.name,
  );
  if (!deployment) {
    return conditions;
  }
  const desired = deployment.spec?.replicas ?? 1;
  const ready = deployment.status?.readyReplicas ?? 0;
  const ok = desired > 0 && ready >= desired;
  return [
    ...conditions,
    {
      type: 'ProxyReady',
      status: ok ? 'True' : 'False',
      reason: ok ? 'DeploymentReady' : 'DeploymentNotReady',
      message: `${ready}/${desired} proxy replicas ready (Deployment ${namespace}/${deployment.metadata.name})`,
    },
  ];
}

/** Matches `matchLabels` and the common `matchExpressions` operators. */
export function matchesSelector(
  labels: Record<string, string> | undefined,
  selector: LabelSelector | undefined,
): boolean {
  if (!selector) {
    return true;
  }
  const l = labels ?? {};
  for (const [k, v] of Object.entries(selector.matchLabels ?? {})) {
    if (l[k] !== v) {
      return false;
    }
  }
  for (const expr of selector.matchExpressions ?? []) {
    const has = expr.key in l;
    const values = expr.values ?? [];
    switch (expr.operator) {
      case 'In':
        if (!has || !values.includes(l[expr.key])) return false;
        break;
      case 'NotIn':
        if (has && values.includes(l[expr.key])) return false;
        break;
      case 'Exists':
        if (!has) return false;
        break;
      case 'DoesNotExist':
        if (has) return false;
        break;
      default:
        return false;
    }
  }
  return true;
}

function formatSelector(selector: LabelSelector | undefined): string {
  if (!selector) {
    return '';
  }
  const parts = Object.entries(selector.matchLabels ?? {}).map(
    ([k, v]) => `${k}=${v}`,
  );
  for (const e of selector.matchExpressions ?? []) {
    parts.push(
      e.values?.length
        ? `${e.key} ${e.operator.toLowerCase()} (${e.values.join(',')})`
        : `${e.operator === 'DoesNotExist' ? '!' : ''}${e.key}`,
    );
  }
  return parts.join(', ');
}

function backendType(spec: AgentgatewayBackendResource['spec']): BackendType {
  if (spec?.mcp) return 'mcp';
  if (spec?.a2a) return 'a2a';
  if (spec?.ai) return 'llm';
  if (spec?.static) return 'static';
  return 'other';
}

const PROVIDER_META_KEYS = new Set(['host', 'port', 'path', 'name']);

function llmProvider(
  spec: LlmProviderSpec & { name?: string },
  priorityGroup?: number,
): LlmProviderSummary {
  const provider =
    Object.keys(spec).find(
      k => !PROVIDER_META_KEYS.has(k) && typeof spec[k] === 'object',
    ) ?? 'unknown';
  const model = (spec[provider] as { model?: string } | undefined)?.model;
  return { provider, name: spec.name, model, priorityGroup };
}

function accessRules(
  policy: ResourceRef,
  spec: AgentgatewayPolicyResource['spec'],
): AccessRule[] {
  const rule = (
    scope: AccessRule['scope'],
    auth: AuthorizationSpec | undefined,
  ): AccessRule[] => {
    const expressions = auth?.policy?.matchExpressions ?? [];
    if (expressions.length === 0) {
      return [];
    }
    return [
      {
        policy,
        scope,
        action: auth?.action ?? 'Allow',
        expressions,
        referencedTools:
          scope === 'mcp' ? extractReferencedTools(expressions) : [],
      },
    ];
  };
  return [
    ...rule('mcp', spec?.backend?.mcp?.authorization),
    ...rule('http', spec?.traffic?.authorization),
  ];
}

function policySections(spec: AgentgatewayPolicyResource['spec']): string[] {
  const sections: string[] = [];
  for (const top of ['traffic', 'backend', 'frontend'] as const) {
    const value = spec?.[top] as Record<string, unknown> | undefined;
    for (const [k, v] of Object.entries(value ?? {})) {
      if (k === 'mcp' && v && typeof v === 'object') {
        for (const sub of Object.keys(v)) sections.push(`${top}.mcp.${sub}`);
      } else {
        sections.push(`${top}.${k}`);
      }
    }
  }
  return sections.sort();
}

/**
 * Turns raw cluster resources into the normalized model.
 * Pure function: no I/O, safe to unit test with fixtures.
 */
export function buildSnapshot(
  cluster: string,
  state: ClusterState,
): ClusterSnapshot {
  const agClasses = new Set(
    state.gatewayClasses
      .filter(c => c.spec?.controllerName === AGENTGATEWAY_CONTROLLER_NAME)
      .map(c => c.metadata.name),
  );

  const gateways: GatewayResource[] = state.gateways.filter(g =>
    agClasses.has(g.spec?.gatewayClassName ?? ''),
  );
  const gatewayKeys = new Set(
    gateways.map(g => key(g.metadata.namespace ?? 'default', g.metadata.name)),
  );

  // backend key -> route bindings; route key -> backend keys; route key -> gateway refs
  const bindingsByBackend = new Map<string, RouteBinding[]>();
  const gatewaysByRoute = new Map<string, ResourceRef[]>();
  const backendsByRoute = new Map<string, Set<string>>();

  for (const route of state.httpRoutes) {
    const ns = route.metadata.namespace ?? 'default';
    const routeKey = key(ns, route.metadata.name);
    const parents = (route.spec?.parentRefs ?? [])
      .filter(
        p =>
          (p.group ?? GATEWAY_API_GROUP) === GATEWAY_API_GROUP &&
          (p.kind ?? 'Gateway') === 'Gateway',
      )
      .map(p => ({ cluster, namespace: p.namespace ?? ns, name: p.name }))
      .filter(p => gatewayKeys.has(key(p.namespace, p.name)));
    if (parents.length === 0) {
      continue;
    }
    gatewaysByRoute.set(routeKey, parents);

    for (const rule of route.spec?.rules ?? []) {
      const paths = (rule.matches ?? [])
        .map(m => m.path?.value)
        .filter((p): p is string => !!p);
      for (const ref of rule.backendRefs ?? []) {
        if (
          ref.group !== AGENTGATEWAY_API_GROUP ||
          ref.kind !== 'AgentgatewayBackend'
        ) {
          continue;
        }
        const backendKey = key(ref.namespace ?? ns, ref.name);
        if (!backendsByRoute.has(routeKey)) {
          backendsByRoute.set(routeKey, new Set());
        }
        backendsByRoute.get(routeKey)!.add(backendKey);
        const list = bindingsByBackend.get(backendKey) ?? [];
        const existing = list.find(
          b => b.route.name === route.metadata.name && b.route.namespace === ns,
        );
        if (existing) {
          existing.paths = [...new Set([...existing.paths, ...paths])];
        } else {
          list.push({
            route: { cluster, namespace: ns, name: route.metadata.name },
            gateways: parents,
            hostnames: route.spec?.hostnames ?? [],
            paths: paths.length ? paths : ['/'],
          });
        }
        bindingsByBackend.set(backendKey, list);
      }
    }
  }

  const policies: PolicySummary[] = state.policies.map(p => {
    const base = summarize(cluster, p, [
      ...(p.status?.conditions ?? []),
      ...(p.status?.ancestors ?? []).flatMap(a => a.conditions ?? []),
    ]);
    return {
      ...base,
      targets: [
        ...(p.spec?.targetRefs ?? []).map(t => ({
          group: t.group,
          kind: t.kind,
          name: t.name,
        })),
        ...(p.spec?.targetSelectors ?? []).map(t => ({
          group: t.group,
          kind: t.kind,
          name: `{${formatSelector({ matchLabels: t.matchLabels })}}`,
        })),
      ],
      sections: policySections(p.spec),
      rules: accessRules(base.ref, p.spec),
    };
  });

  /** Policies in `namespace` targeting the given object directly or by label. */
  const policiesTargeting = (
    group: string,
    kind: string,
    namespace: string,
    name: string,
    labels: Record<string, string>,
  ) =>
    state.policies.filter(
      p =>
        (p.metadata.namespace ?? 'default') === namespace &&
        ((p.spec?.targetRefs ?? []).some(
          t => t.group === group && t.kind === kind && t.name === name,
        ) ||
          (p.spec?.targetSelectors ?? []).some(
            t =>
              t.group === group &&
              t.kind === kind &&
              matchesSelector(labels, { matchLabels: t.matchLabels }),
          )),
    );

  const policyByKey = new Map(
    policies.map(p => [key(p.ref.namespace, p.ref.name), p]),
  );

  const backends: BackendSummary[] = state.backends.map(b => {
    const ns = b.metadata.namespace ?? 'default';
    const name = b.metadata.name;
    const backendKey = key(ns, name);
    const routes = bindingsByBackend.get(backendKey) ?? [];

    // Direct policies, then inherited from routes and their gateways.
    const attached = [
      ...policiesTargeting(
        AGENTGATEWAY_API_GROUP,
        'AgentgatewayBackend',
        ns,
        name,
        b.metadata.labels ?? {},
      ),
      ...routes.flatMap(r => {
        const route = state.httpRoutes.find(
          h =>
            h.metadata.name === r.route.name &&
            (h.metadata.namespace ?? 'default') === r.route.namespace,
        );
        return [
          ...policiesTargeting(
            GATEWAY_API_GROUP,
            'HTTPRoute',
            r.route.namespace,
            r.route.name,
            route?.metadata.labels ?? {},
          ),
          ...r.gateways.flatMap(g => {
            const gw = gateways.find(
              x =>
                x.metadata.name === g.name &&
                (x.metadata.namespace ?? 'default') === g.namespace,
            );
            return policiesTargeting(
              GATEWAY_API_GROUP,
              'Gateway',
              g.namespace,
              g.name,
              gw?.metadata.labels ?? {},
            );
          }),
        ];
      }),
    ];
    const uniquePolicyKeys = [
      ...new Set(
        attached.map(p =>
          key(p.metadata.namespace ?? 'default', p.metadata.name),
        ),
      ),
    ];
    const summaries = uniquePolicyKeys
      .map(k => policyByKey.get(k))
      .filter((p): p is PolicySummary => !!p);

    const type = backendType(b.spec);
    const summary: BackendSummary = {
      ...summarize(cluster, b),
      type,
      routes,
      policies: summaries.map(p => p.ref),
      // MCP rules only apply to MCP backends; HTTP rules apply to all.
      accessRules: summaries
        .flatMap(p => p.rules)
        .filter(r => r.scope === 'http' || type === 'mcp'),
    };

    if (b.spec?.mcp) {
      summary.mcp = {
        targets: b.spec.mcp.targets.map((t): McpTargetSummary => {
          if (t.static) {
            return {
              name: t.name,
              type: 'static',
              host: t.static.host ?? t.static.backendRef?.name,
              port: t.static.port,
              path: t.static.path,
              protocol: t.static.protocol,
            };
          }
          // Without a namespace selector only the backend's namespace is
          // searched. With one, namespace labels are needed to resolve it.
          const nsSelector = t.selector?.namespaces;
          const inScope: ((n: string) => boolean) | undefined = !nsSelector
            ? n => n === ns
            : state.namespaces &&
              (n =>
                state.namespaces!.some(
                  o =>
                    o.metadata.name === n &&
                    matchesSelector(o.metadata.labels, nsSelector),
                ));
          const matched = inScope
            ? state.mcpServices.filter(
                (s: ServiceResource) =>
                  inScope(s.metadata.namespace ?? 'default') &&
                  matchesSelector(s.metadata.labels, t.selector?.services),
              )
            : undefined;
          const services = matched?.map(s => ({
            cluster,
            namespace: s.metadata.namespace ?? 'default',
            name: s.metadata.name,
          }));
          // The transport comes from each Service port's appProtocol.
          const protocols = new Set(
            (matched ?? []).flatMap(s =>
              (s.spec?.ports ?? [])
                .map(p => p.appProtocol && MCP_APP_PROTOCOLS[p.appProtocol])
                .filter((p): p is 'StreamableHTTP' | 'SSE' => !!p),
            ),
          );
          return {
            name: t.name,
            type: 'selector',
            selector: [
              t.selector?.namespaces &&
                `namespaces: ${formatSelector(t.selector.namespaces)}`,
              t.selector?.services &&
                `services: ${formatSelector(t.selector.services)}`,
            ]
              .filter(Boolean)
              .join('; '),
            protocol: protocols.size
              ? [...protocols].sort().join(', ')
              : undefined,
            services,
          };
        }),
        failureMode:
          b.spec.mcp.failureMode === 'FailOpen' ? 'FailOpen' : 'FailClosed',
      };
    }
    if (b.spec?.a2a) {
      summary.a2a = { host: b.spec.a2a.host, port: b.spec.a2a.port };
    }
    if (b.spec?.ai) {
      const providers: LlmProviderSummary[] = [];
      if (b.spec.ai.provider) {
        providers.push(llmProvider(b.spec.ai.provider));
      }
      (b.spec.ai.groups ?? []).forEach((g, i) =>
        g.providers.forEach(p => providers.push(llmProvider(p, i))),
      );
      summary.llm = { providers };
    }
    return summary;
  });

  return {
    gateways: gateways.map(g => ({
      ...summarize(cluster, g, gatewayConditions(g, state.proxyDeployments)),
      gatewayClassName: g.spec?.gatewayClassName ?? '',
      addresses: (g.status?.addresses ?? []).map(a => a.value),
      listeners: (g.spec?.listeners ?? []).map(l => ({
        name: l.name,
        protocol: l.protocol,
        port: l.port,
        hostname: l.hostname,
      })),
    })),
    backends,
    policies,
  };
}
