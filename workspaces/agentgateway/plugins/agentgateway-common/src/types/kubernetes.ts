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

/*
 * Minimal shapes of the Kubernetes resources the plugin reads. Only the fields
 * the plugin uses are declared; everything else is passed through untyped.
 * Source of truth: agentgateway.dev/v1alpha1 CRDs and Gateway API v1.
 */

/** API group of the agentgateway CRDs. @public */
export const AGENTGATEWAY_API_GROUP = 'agentgateway.dev';
/** API version of the agentgateway CRDs that this plugin reads. @public */
export const AGENTGATEWAY_API_VERSION = 'v1alpha1';
/** API group of the Kubernetes Gateway API. @public */
export const GATEWAY_API_GROUP = 'gateway.networking.k8s.io';
/** Gateway API version that this plugin reads. @public */
export const GATEWAY_API_VERSION = 'v1';
/**
 * Service `appProtocol` values that mark a Service as an MCP server, mapped to
 * the MCP transport they select. Includes the legacy `kgateway.dev` names the
 * controller still accepts.
 *
 * @public
 */
export const MCP_APP_PROTOCOLS: Record<string, 'StreamableHTTP' | 'SSE'> = {
  'agentgateway.dev/mcp': 'StreamableHTTP',
  'agentgateway.dev/mcp-sse': 'SSE',
  'kgateway.dev/mcp': 'StreamableHTTP',
  'kgateway.dev/mcp-sse': 'SSE',
};
/** Controller name written into GatewayClass resources managed by agentgateway. @public */
export const AGENTGATEWAY_CONTROLLER_NAME = 'agentgateway.dev/agentgateway';

/** @public */
export interface KubernetesObjectMeta {
  name: string;
  namespace?: string;
  uid?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  creationTimestamp?: string;
  generation?: number;
}

/** @public */
export interface KubernetesCondition {
  type: string;
  status: 'True' | 'False' | 'Unknown';
  reason?: string;
  message?: string;
  lastTransitionTime?: string;
  observedGeneration?: number;
}

/** @public */
export interface KubernetesObject<TSpec = unknown, TStatus = unknown> {
  apiVersion?: string;
  kind?: string;
  metadata: KubernetesObjectMeta;
  spec?: TSpec;
  status?: TStatus;
}

/** @public */
export interface LabelSelector {
  matchLabels?: Record<string, string>;
  matchExpressions?: Array<{
    key: string;
    operator: string;
    values?: string[];
  }>;
}

/** @public */
export interface McpTargetSpec {
  name: string;
  static?: {
    host?: string;
    backendRef?: { name: string };
    port: number;
    path?: string;
    protocol?: string;
  };
  selector?: {
    namespaces?: LabelSelector;
    services?: LabelSelector;
  };
  condition?: string;
}

/** @public */
export interface LlmProviderSpec {
  openai?: { model?: string };
  anthropic?: { model?: string };
  gemini?: { model?: string };
  vertexai?: { model?: string };
  bedrock?: { model?: string; region?: string };
  azureopenai?: { model?: string };
  host?: string;
  port?: number;
  [provider: string]: unknown;
}

/** @public */
export interface AgentgatewayBackendSpec {
  static?: { host: string; port: number };
  a2a?: { host: string; port: number };
  ai?: {
    provider?: LlmProviderSpec;
    groups?: Array<{
      providers: Array<{ name: string } & LlmProviderSpec>;
    }>;
  };
  mcp?: {
    targets: McpTargetSpec[];
    sessionRouting?: string;
    failureMode?: string;
  };
}

/** @public */
export type AgentgatewayBackendResource = KubernetesObject<
  AgentgatewayBackendSpec,
  { conditions?: KubernetesCondition[] }
>;

/** @public */
export interface PolicyTargetReference {
  group: string;
  kind: string;
  name: string;
  sectionName?: string;
}

/** @public */
export interface AuthorizationSpec {
  action?: 'Allow' | 'Deny' | 'Require';
  policy: { matchExpressions: string[] };
}

/** @public */
export interface AgentgatewayPolicySpec {
  targetRefs?: PolicyTargetReference[];
  targetSelectors?: Array<{
    group: string;
    kind: string;
    matchLabels?: Record<string, string>;
  }>;
  traffic?: {
    authorization?: AuthorizationSpec;
    jwtAuthentication?: unknown;
    [key: string]: unknown;
  };
  backend?: {
    mcp?: {
      authorization?: AuthorizationSpec;
      guardrails?: unknown;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  frontend?: Record<string, unknown>;
}

/** @public */
export type AgentgatewayPolicyResource = KubernetesObject<
  AgentgatewayPolicySpec,
  {
    ancestors?: Array<{
      ancestorRef: PolicyTargetReference & { namespace?: string };
      conditions?: KubernetesCondition[];
    }>;
    conditions?: KubernetesCondition[];
  }
>;

/** @public */
export interface GatewaySpec {
  gatewayClassName: string;
  listeners: Array<{
    name: string;
    protocol: string;
    port: number;
    hostname?: string;
  }>;
}

/** @public */
export type GatewayResource = KubernetesObject<
  GatewaySpec,
  {
    addresses?: Array<{ type?: string; value: string }>;
    conditions?: KubernetesCondition[];
  }
>;

/** @public */
export interface ParentReference {
  group?: string;
  kind?: string;
  name: string;
  namespace?: string;
  sectionName?: string;
}

/** @public */
export interface BackendReference {
  group?: string;
  kind?: string;
  name: string;
  namespace?: string;
  port?: number;
}

/** @public */
export interface HTTPRouteSpec {
  parentRefs?: ParentReference[];
  hostnames?: string[];
  rules?: Array<{
    matches?: Array<{
      path?: { type?: string; value?: string };
      headers?: Array<{ name: string; value: string }>;
    }>;
    backendRefs?: BackendReference[];
  }>;
}

/** @public */
export type HTTPRouteResource = KubernetesObject<
  HTTPRouteSpec,
  {
    parents?: Array<{
      parentRef: ParentReference;
      controllerName?: string;
      conditions?: KubernetesCondition[];
    }>;
  }
>;

/**
 * The parts of a proxy Deployment the plugin reads to tell whether a Gateway
 * can serve traffic.
 *
 * @public
 */
export type DeploymentResource = KubernetesObject<
  { replicas?: number },
  { replicas?: number; readyReplicas?: number; availableReplicas?: number }
>;

/** Label agentgateway sets on the proxy Deployment of each Gateway. @public */
export const GATEWAY_NAME_LABEL = 'gateway.networking.k8s.io/gateway-name';

/** @public */
export type ServiceResource = KubernetesObject<{
  selector?: Record<string, string>;
  ports?: Array<{
    name?: string;
    port: number;
    targetPort?: number | string;
    appProtocol?: string;
  }>;
}>;
