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
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
  Entity,
} from '@backstage/catalog-model';
import {
  ANNOTATION_AGENTGATEWAY_KIND,
  ANNOTATION_AGENTGATEWAY_RESOURCE,
  agentgatewayEntityName,
  AgentgatewayOverview,
  BackendSummary,
  GatewaySummary,
  ResourceSummary,
  stringifyResourceRef,
} from '@backstage-community/plugin-agentgateway-common';

/**
 * Values applied to every entity the provider creates.
 *
 * @public
 */
export interface TransformOptions {
  /** Owner used when a resource has no owner label or annotation. */
  defaultOwner: string;
  /** Lifecycle set on created components and APIs. */
  lifecycle: string;
  /** System the created entities belong to, if any. */
  system?: string;
}

function baseMetadata(
  summary: ResourceSummary,
  kind: 'AgentgatewayBackend' | 'Gateway',
  name: string,
  tags: string[],
): Entity['metadata'] {
  // Not a `url:` location, so the catalog does not render a broken "View source" link.
  const location = `agentgateway:${stringifyResourceRef(summary.ref)}`;
  return {
    name,
    title: summary.ref.name,
    ...(summary.description ? { description: summary.description } : {}),
    tags: ['agentgateway', ...tags],
    annotations: {
      [ANNOTATION_LOCATION]: location,
      [ANNOTATION_ORIGIN_LOCATION]: location,
      [ANNOTATION_AGENTGATEWAY_RESOURCE]: stringifyResourceRef(summary.ref),
      [ANNOTATION_AGENTGATEWAY_KIND]: kind,
    },
  };
}

function gatewayEntity(gw: GatewaySummary, opts: TransformOptions): Entity {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Resource',
    metadata: baseMetadata(
      gw,
      'Gateway',
      agentgatewayEntityName(gw.ref, 'gateway'),
      ['gateway'],
    ),
    spec: {
      type: 'ai-gateway',
      owner: gw.owner ?? opts.defaultOwner,
      ...(opts.system ? { system: opts.system } : {}),
    },
  };
}

function gatewayDependencies(b: BackendSummary): string[] {
  const refs = b.routes.flatMap(r =>
    r.gateways.map(
      g => `resource:default/${agentgatewayEntityName(g, 'gateway')}`,
    ),
  );
  return [...new Set(refs)].sort();
}

/** A readable description of the MCP endpoint, used as the API definition. */
function mcpDefinition(b: BackendSummary): string {
  const lines = [
    `# MCP endpoint served by agentgateway`,
    `backend: ${b.ref.namespace}/${b.ref.name} (cluster ${b.ref.cluster})`,
    `failureMode: ${b.mcp?.failureMode ?? 'FailClosed'}`,
    `routes:`,
    ...(b.routes.length
      ? b.routes.flatMap(r =>
          r.paths.map(
            p => `  - ${r.hostnames.length ? r.hostnames.join(',') : '*'}${p}`,
          ),
        )
      : ['  []']),
    `targets:`,
    ...(b.mcp?.targets ?? []).map(t =>
      t.type === 'static'
        ? `  - ${t.name}: ${t.host}:${t.port}${t.path ?? ''} (${
            t.protocol ?? 'StreamableHTTP'
          })`
        : `  - ${t.name}: selector {${t.selector}}${
            t.services?.length
              ? ` -> ${t.services.map(s => s.name).join(', ')}`
              : ''
          }${t.protocol ? ` (${t.protocol})` : ''}`,
    ),
  ];
  return `${lines.join('\n')}\n`;
}

function backendEntities(b: BackendSummary, opts: TransformOptions): Entity[] {
  const owner = b.owner ?? opts.defaultOwner;
  const common = {
    owner,
    lifecycle: opts.lifecycle,
    ...(opts.system ? { system: opts.system } : {}),
  };
  const dependsOn = gatewayDependencies(b);

  switch (b.type) {
    case 'mcp': {
      const name = agentgatewayEntityName(b.ref);
      const apiName = agentgatewayEntityName(b.ref, 'api');
      return [
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: baseMetadata(b, 'AgentgatewayBackend', name, ['mcp']),
          spec: {
            type: 'mcp-server',
            ...common,
            providesApis: [`api:default/${apiName}`],
            dependsOn,
          },
        },
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'API',
          metadata: {
            ...baseMetadata(b, 'AgentgatewayBackend', apiName, ['mcp']),
            title: `${b.ref.name} MCP`,
          },
          spec: { type: 'mcp', ...common, definition: mcpDefinition(b) },
        },
      ];
    }
    case 'a2a':
      return [
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: baseMetadata(
            b,
            'AgentgatewayBackend',
            agentgatewayEntityName(b.ref),
            ['a2a'],
          ),
          spec: { type: 'ai-agent', ...common, dependsOn },
        },
      ];
    case 'llm':
      return [
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Resource',
          metadata: baseMetadata(
            b,
            'AgentgatewayBackend',
            agentgatewayEntityName(b.ref),
            [
              'llm',
              ...new Set(
                (b.llm?.providers ?? []).map(p => p.provider.toLowerCase()),
              ),
            ],
          ),
          spec: {
            type: 'llm-provider',
            owner,
            ...(opts.system ? { system: opts.system } : {}),
            dependsOn,
          },
        },
      ];
    default:
      // Plain static backends are ordinary services, not AI resources.
      return [];
  }
}

/** Converts the agentgateway overview into catalog entities. */
export function overviewToEntities(
  overview: AgentgatewayOverview,
  opts: TransformOptions,
): Entity[] {
  return [
    ...overview.gateways.map(g => gatewayEntity(g, opts)),
    ...overview.backends.flatMap(b => backendEntities(b, opts)),
  ];
}
