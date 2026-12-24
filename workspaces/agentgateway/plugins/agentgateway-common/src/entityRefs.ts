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
 * Catalog entity name for an agentgateway resource:
 * `<cluster>-<namespace>-<name><suffix>`, sanitized, and shortened with a
 * hash suffix when longer than 63 characters. Shared by the catalog module
 * (which creates the entities) and the frontend (which links to them).
 *
 * @public
 */
export function agentgatewayEntityName(ref: ResourceRef, suffix = ''): string {
  const raw = `${ref.cluster}-${ref.namespace}-${ref.name}${suffix}`
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (raw.length <= MAX_NAME_LENGTH) {
    return raw;
  }
  return `${raw.slice(0, MAX_NAME_LENGTH - 9).replace(/-$/, '')}-${fnv1a(raw)}`;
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
  const name = agentgatewayEntityName(ref);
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
