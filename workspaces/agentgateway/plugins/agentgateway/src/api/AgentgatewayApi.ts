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

import { createApiRef, FetchApi } from '@backstage/frontend-plugin-api';
import { ResponseError } from '@backstage/errors';
import {
  AgentgatewayOverview,
  BackendSummary,
  ResourceRef,
} from '@backstage-community/plugin-agentgateway-common';

/**
 * Client for the agentgateway backend plugin.
 *
 * @public
 */
export interface AgentgatewayApi {
  /** All gateways, backends and policies across the configured clusters. */
  getOverview(): Promise<AgentgatewayOverview>;
  /** One AgentgatewayBackend with its routes, targets and access rules. */
  getBackend(ref: ResourceRef): Promise<BackendSummary>;
}

/**
 * API reference for {@link AgentgatewayApi}.
 *
 * @public
 */
export const agentgatewayApiRef = createApiRef<AgentgatewayApi>({
  id: 'plugin.agentgateway.api',
});

/** Talks to the agentgateway backend plugin. @public */
export class AgentgatewayClient implements AgentgatewayApi {
  constructor(private readonly deps: { fetchApi: FetchApi }) {}

  /** {@inheritDoc AgentgatewayApi.getOverview} */
  getOverview(): Promise<AgentgatewayOverview> {
    return this.get('/overview');
  }

  /** {@inheritDoc AgentgatewayApi.getBackend} */
  getBackend(ref: ResourceRef): Promise<BackendSummary> {
    const path = [ref.cluster, ref.namespace, ref.name]
      .map(encodeURIComponent)
      .join('/');
    return this.get(`/backends/${path}`);
  }

  private async get<T>(path: string): Promise<T> {
    // `plugin://` URLs are resolved through the discovery API by fetchApi.
    const res = await this.deps.fetchApi.fetch(`plugin://agentgateway${path}`);
    if (!res.ok) {
      throw await ResponseError.fromResponse(res);
    }
    return (await res.json()) as T;
  }
}
