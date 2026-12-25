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

import { SchedulerServiceTaskScheduleDefinitionConfig } from '@backstage/backend-plugin-api';

export interface Config {
  catalog?: {
    providers?: {
      /**
       * Ingests agentgateway MCP servers, A2A agents, LLM providers and
       * gateways into the catalog. Requires the agentgateway backend plugin.
       */
      agentgateway?: {
        /** How often to sync. Defaults to every minute. */
        schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
        /**
         * Owner for resources without a `backstage.io/owner` label or
         * annotation. Defaults to `unknown`.
         */
        defaultOwner?: string;
        /** Lifecycle for created entities. Defaults to `production`. */
        lifecycle?: string;
        /** Optional system to place all created entities in. */
        system?: string;
      };
    };
  };
}
