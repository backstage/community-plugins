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

import { BackendType, ResourceRef } from './types/model';

const MAX_NAME_LENGTH = 63;

/** 32-bit FNV-1a, hex encoded. Small, deterministic and browser-safe. */
function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

/**
 * What a catalog entity represents: a backend, the API of an MCP backend, or
 * a gateway.
 *
 * @public
 */
export type AgentgatewayEntityType = 'backend' | 'api' | 'gateway';

// Gateways and LLM backends are both Resources. `_` is not valid in Kubernetes
// names, so no backend name can clash with a gateway's.
const SUFFIXES: Record<AgentgatewayEntityType, string> = {
  backend: '',
  api: '-api',
  gateway: '_gateway',
};

/**
 * Catalog entity name for an agentgateway resource:
 * `<cluster>.<namespace>.<name>`, with a `-api` or `_gateway` suffix, and
 * shortened with a hash when longer than 63 characters. Cluster and namespace
 * names cannot contain dots, so different resources get different names. Shared
 * by the catalog module (which creates the entities) and the frontend (which
 * links to them).
 *
 * @public
 */
export function agentgatewayEntityName(
  ref: ResourceRef,
  type: AgentgatewayEntityType = 'backend',
): string {
  const raw = `${ref.cluster}.${ref.namespace}.${ref.name}${SUFFIXES[type]}`;
  if (raw.length <= MAX_NAME_LENGTH) {
    return raw;
  }
  return `${raw.slice(0, MAX_NAME_LENGTH - 9).replace(/[-._]+$/, '')}-${fnv1a(
    raw,
  )}`;
}

/**
 * Catalog entity reference for a backend or gateway, or `undefined` for
 * backend types the catalog module does not ingest.
 *
 * @public
 */
export function agentgatewayEntityRef(
  ref: ResourceRef,
  type: BackendType | 'gateway',
): string | undefined {
  const name = agentgatewayEntityName(
    ref,
    type === 'gateway' ? 'gateway' : 'backend',
  );
  switch (type) {
    case 'mcp':
    case 'a2a':
      return `component:default/${name}`;
    case 'llm':
    case 'gateway':
      return `resource:default/${name}`;
    default:
      return undefined;
  }
}
