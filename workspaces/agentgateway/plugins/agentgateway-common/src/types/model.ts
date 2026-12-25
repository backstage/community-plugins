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

import { KubernetesCondition } from './kubernetes';

/*
 * Normalized model returned by the agentgateway backend plugin and consumed by
 * the frontend and the catalog module. Independent of the CRD version.
 */

/** Identifies one Kubernetes object in one configured cluster. @public */
export interface ResourceRef {
  cluster: string;
  namespace: string;
  name: string;
}

/**
 * Health derived from status conditions:
 * - `healthy`: every relevant condition is `True`.
 * - `degraded`: at least one relevant condition is `False`.
 * - `unknown`: no relevant conditions reported yet.
 *
 * @public
 */
export type HealthStatus = 'healthy' | 'degraded' | 'unknown';

/**
 * What an AgentgatewayBackend fronts: an MCP server, an A2A agent, LLM providers, a static host, or something else.
 *
 * @public
 */
export type BackendType = 'mcp' | 'a2a' | 'llm' | 'static' | 'other';

/** Fields shared by every summarized resource. @public */
export interface ResourceSummary {
  ref: ResourceRef;
  /** Value of the `backstage.io/owner` label or annotation, if any. */
  owner?: string;
  /** Value of the `backstage.io/description` annotation, if any. */
  description?: string;
  labels: Record<string, string>;
  health: HealthStatus;
  conditions: KubernetesCondition[];
  createdAt?: string;
}

/** An HTTPRoute rule that forwards to a backend. @public */
export interface RouteBinding {
  route: ResourceRef;
  gateways: ResourceRef[];
  hostnames: string[];
  paths: string[];
}

/**
 * One upstream MCP server behind an MCP backend, either a static host or Services picked by a label selector.
 *
 * @public
 */
export interface McpTargetSummary {
  name: string;
  /** `static` targets point at a host; `selector` targets discover Services by label. */
  type: 'static' | 'selector';
  host?: string;
  port?: number;
  path?: string;
  protocol?: string;
  /** Rendered label selector, e.g. `mcp=enabled`. */
  selector?: string;
  /** Services matched by a selector target. */
  services?: ResourceRef[];
}

/**
 * One LLM provider configured on an AI backend.
 *
 * @public
 */
export interface LlmProviderSummary {
  /** Provider type, e.g. `openai`, `anthropic`, `bedrock`. */
  provider: string;
  name?: string;
  model?: string;
  /** Failover priority group index (0 = highest priority). */
  priorityGroup?: number;
}

/**
 * One authorization rule as declared in an AgentgatewayPolicy.
 *
 * These are *declared* rules. Whether a given caller can actually use a tool
 * depends on evaluating the CEL expressions against that caller's identity.
 *
 * @public
 */
export interface AccessRule {
  policy: ResourceRef;
  /** `mcp` rules filter `tools/list` and reject `tools/call`; `http` rules reject requests. */
  scope: 'mcp' | 'http';
  action: 'Allow' | 'Deny' | 'Require';
  expressions: string[];
  /** Tool names referenced literally in the expressions, e.g. `mcp.tool.name == "fetch"`. */
  referencedTools: string[];
}

/**
 * An AgentgatewayPolicy, its targets and the access rules it declares.
 *
 * @public
 */
export interface PolicySummary extends ResourceSummary {
  targets: Array<{ group: string; kind: string; name: string }>;
  /** Which policy sections are set, e.g. `traffic.authorization`, `backend.mcp.authorization`. */
  sections: string[];
  rules: AccessRule[];
}

/**
 * An AgentgatewayBackend with its routes, attached policies and type-specific details.
 *
 * @public
 */
export interface BackendSummary extends ResourceSummary {
  type: BackendType;
  routes: RouteBinding[];
  policies: ResourceRef[];
  accessRules: AccessRule[];
  mcp?: {
    targets: McpTargetSummary[];
    /**
     * `FailClosed` (the agentgateway default) fails the whole MCP session when
     * any target is unavailable; `FailOpen` skips unavailable targets.
     */
    failureMode: 'FailOpen' | 'FailClosed';
  };
  a2a?: { host: string; port: number };
  llm?: { providers: LlmProviderSummary[] };
}

/**
 * A Gateway API Gateway that uses the agentgateway GatewayClass.
 *
 * @public
 */
export interface GatewaySummary extends ResourceSummary {
  gatewayClassName: string;
  addresses: string[];
  listeners: Array<{
    name: string;
    protocol: string;
    port: number;
    hostname?: string;
  }>;
}

/**
 * Whether a configured cluster could be read on the last refresh.
 *
 * @public
 */
export interface ClusterStatus {
  name: string;
  reachable: boolean;
  error?: string;
  /**
   * When the cluster was last read successfully (ISO 8601). Missing if it has
   * not been read since the backend started, so its resources are unknown.
   */
  lastSuccessAt?: string;
}

/** Response of `GET /overview`. @public */
export interface AgentgatewayOverview {
  clusters: ClusterStatus[];
  gateways: GatewaySummary[];
  backends: BackendSummary[];
  policies: PolicySummary[];
}
