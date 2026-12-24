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

import { KubernetesCondition } from './types/kubernetes';
import { HealthStatus } from './types/model';

/** Condition types that signal readiness across agentgateway and Gateway API. */
const RELEVANT_CONDITIONS = new Set([
  'Accepted',
  'Programmed',
  'Ready',
  'ResolvedRefs',
  'Attached',
  // Added by the backend from the Gateway's proxy Deployment.
  'ProxyReady',
]);

const DEGRADED_REASON = /^(Partially|Invalid|Error|Failed|Unresolved)/;

/**
 * Derives a health status from Kubernetes status conditions.
 *
 * @public
 */
export function healthFromConditions(
  conditions: KubernetesCondition[] | undefined,
): HealthStatus {
  const relevant = (conditions ?? []).filter(c =>
    RELEVANT_CONDITIONS.has(c.type),
  );
  if (relevant.length === 0) {
    return 'unknown';
  }
  // agentgateway reports e.g. `Accepted=True` with reason `PartiallyValid`
  // when parts of a resource could not be translated (such as a missing Secret).
  if (
    relevant.some(
      c => c.status === 'False' || DEGRADED_REASON.test(c.reason ?? ''),
    )
  ) {
    return 'degraded';
  }
  if (relevant.every(c => c.status === 'True')) {
    return 'healthy';
  }
  return 'unknown';
}

/**
 * Extracts tool names compared literally in CEL expressions, such as
 * `mcp.tool.name == "fetch"` or `mcp.tool.name in ["a", "b"]`.
 * Dynamic expressions (e.g. `startsWith`) are not resolved.
 *
 * @public
 */
export function extractReferencedTools(expressions: string[]): string[] {
  const tools = new Set<string>();
  const eq = /mcp\.tool\.name\s*==\s*["']([^"']+)["']/g;
  const inList = /mcp\.tool\.name\s+in\s+\[([^\]]*)\]/g;
  for (const expr of expressions) {
    for (const m of expr.matchAll(eq)) {
      tools.add(m[1]);
    }
    for (const m of expr.matchAll(inList)) {
      for (const item of m[1].matchAll(/["']([^"']+)["']/g)) {
        tools.add(item[1]);
      }
    }
  }
  return [...tools].sort();
}
