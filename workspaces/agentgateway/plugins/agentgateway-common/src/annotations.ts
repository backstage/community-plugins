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

import { ResourceRef } from './types/model';

/**
 * Catalog entity annotation linking an entity to an agentgateway resource.
 * Value format: `<cluster>/<namespace>/<name>`.
 *
 * @public
 */
export const ANNOTATION_AGENTGATEWAY_RESOURCE = 'agentgateway.dev/resource';

/**
 * Catalog entity annotation with the kind of the linked resource:
 * `AgentgatewayBackend` or `Gateway`.
 *
 * @public
 */
export const ANNOTATION_AGENTGATEWAY_KIND = 'agentgateway.dev/kind';

/**
 * Label or annotation on a Kubernetes object naming its Backstage owner.
 *
 * @public
 */
export const OWNER_KEY = 'backstage.io/owner';

/**
 * Annotation on a Kubernetes object with a human-readable description.
 *
 * @public
 */
export const DESCRIPTION_KEY = 'backstage.io/description';

/**
 * Formats a resource reference as an annotation value.
 *
 * @public
 */
export function stringifyResourceRef(ref: ResourceRef): string {
  return `${ref.cluster}/${ref.namespace}/${ref.name}`;
}

/**
 * Parses an annotation value produced by {@link stringifyResourceRef}.
 * Returns `undefined` for malformed values.
 *
 * @public
 */
export function parseResourceRef(
  value: string | undefined,
): ResourceRef | undefined {
  if (!value) {
    return undefined;
  }
  const parts = value.split('/');
  if (parts.length !== 3 || parts.some(p => p.trim() === '')) {
    return undefined;
  }
  const [cluster, namespace, name] = parts;
  return { cluster, namespace, name };
}
