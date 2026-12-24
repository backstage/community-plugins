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
  AuthService,
  DiscoveryService,
  LoggerService,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';
import { ResponseError } from '@backstage/errors';
import {
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import { AgentgatewayOverview } from '@backstage-community/plugin-agentgateway-common';
import { overviewToEntities, TransformOptions } from './transform';

const PROVIDER_NAME = 'agentgateway';

/**
 * Syncs agentgateway resources into the catalog by reading the agentgateway
 * backend plugin's overview API with service credentials.
 *
 * @public
 */
export class AgentgatewayEntityProvider implements EntityProvider {
  private connection?: EntityProviderConnection;

  constructor(
    private readonly deps: {
      auth: AuthService;
      discovery: DiscoveryService;
      logger: LoggerService;
      taskRunner: SchedulerServiceTaskRunner;
      options: TransformOptions;
      fetch?: typeof fetch;
    },
  ) {}

  /** {@inheritDoc @backstage/plugin-catalog-node#EntityProvider.getProviderName} */
  getProviderName(): string {
    return PROVIDER_NAME;
  }

  /** {@inheritDoc @backstage/plugin-catalog-node#EntityProvider.connect} */
  async connect(connection: EntityProviderConnection): Promise<void> {
    this.connection = connection;
    await this.deps.taskRunner.run({
      id: `${PROVIDER_NAME}:refresh`,
      fn: async () => {
        try {
          await this.refresh();
        } catch (e) {
          this.deps.logger.warn(
            `agentgateway catalog sync failed, keeping existing entities: ${e}`,
          );
        }
      },
    });
  }

  /**
   * Fetches the overview and replaces all entities owned by this provider. If a
   * cluster's state is unknown, entities are only added or updated.
   */
  async refresh(): Promise<void> {
    if (!this.connection) {
      throw new Error('agentgateway entity provider is not connected');
    }
    const overview = await this.fetchOverview();
    // Clusters not read since the backend started: their resources are unknown,
    // not gone, so entities must not be removed.
    let incomplete = false;
    for (const c of overview.clusters.filter(x => !x.reachable)) {
      if (!c.lastSuccessAt) {
        incomplete = true;
      }
      this.deps.logger.warn(
        `agentgateway cluster ${c.name} is unreachable (${c.error}); ${
          c.lastSuccessAt
            ? 'using its last known state'
            : 'its state is unknown, so no entities are removed'
        }`,
      );
    }
    const entities = overviewToEntities(overview, this.deps.options).map(
      entity => ({ entity, locationKey: `${PROVIDER_NAME}-provider` }),
    );
    await this.connection.applyMutation(
      incomplete
        ? { type: 'delta', added: entities, removed: [] }
        : { type: 'full', entities },
    );
    this.deps.logger.info(
      `agentgateway catalog sync: ${entities.length} entities from ${overview.clusters.length} cluster(s)`,
    );
  }

  private async fetchOverview(): Promise<AgentgatewayOverview> {
    const { auth, discovery } = this.deps;
    const baseUrl = await discovery.getBaseUrl('agentgateway');
    const { token } = await auth.getPluginRequestToken({
      onBehalfOf: await auth.getOwnServiceCredentials(),
      targetPluginId: 'agentgateway',
    });
    const res = await (this.deps.fetch ?? fetch)(`${baseUrl}/overview`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw await ResponseError.fromResponse(res);
    }
    return (await res.json()) as AgentgatewayOverview;
  }
}
