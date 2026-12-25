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
  coreServices,
  createBackendModule,
  readSchedulerServiceTaskScheduleDefinitionFromConfig,
} from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { AgentgatewayEntityProvider } from './AgentgatewayEntityProvider';

/**
 * Catalog module that ingests agentgateway MCP servers, A2A agents,
 * LLM providers and gateways as catalog entities.
 *
 * @public
 */
export const catalogModuleAgentgateway = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'agentgateway',
  register(reg) {
    reg.registerInit({
      deps: {
        catalog: catalogProcessingExtensionPoint,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        scheduler: coreServices.scheduler,
        discovery: coreServices.discovery,
        auth: coreServices.auth,
      },
      async init({ catalog, config, logger, scheduler, discovery, auth }) {
        const providerConfig = config.getOptionalConfig(
          'catalog.providers.agentgateway',
        );
        const schedule = providerConfig?.has('schedule')
          ? readSchedulerServiceTaskScheduleDefinitionFromConfig(
              providerConfig.getConfig('schedule'),
            )
          : {
              frequency: { minutes: 1 },
              timeout: { minutes: 1 },
              initialDelay: { seconds: 15 },
            };

        catalog.addEntityProvider(
          new AgentgatewayEntityProvider({
            auth,
            discovery,
            logger,
            taskRunner: scheduler.createScheduledTaskRunner(schedule),
            options: {
              defaultOwner:
                providerConfig?.getOptionalString('defaultOwner') ?? 'unknown',
              lifecycle:
                providerConfig?.getOptionalString('lifecycle') ?? 'production',
              system: providerConfig?.getOptionalString('system'),
            },
          }),
        );
      },
    });
  },
});
