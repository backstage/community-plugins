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
  ApiBlueprint,
  createFrontendPlugin,
  fetchApiRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import {
  EntityCardBlueprint,
  EntityContentBlueprint,
} from '@backstage/plugin-catalog-react/alpha';
import { agentgatewayApiRef, AgentgatewayClient } from './api/AgentgatewayApi';
import { isAgentgatewayEntity } from './filters';
import { RiRouteLine } from '@remixicon/react';
import { rootRouteRef } from './routes';

const agentgatewayApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: agentgatewayApiRef,
      deps: { fetchApi: fetchApiRef },
      factory: ({ fetchApi }) => new AgentgatewayClient({ fetchApi }),
    }),
});

const overviewPage = PageBlueprint.make({
  params: {
    path: '/agentgateway',
    title: 'agentgateway',
    icon: <RiRouteLine />,
    routeRef: rootRouteRef,
    loader: () =>
      import('./components/OverviewPage').then(m => <m.OverviewPage />),
  },
});

const entityContent = EntityContentBlueprint.make({
  params: {
    path: '/agentgateway',
    title: 'agentgateway',
    group: 'operation',
    filter: isAgentgatewayEntity,
    loader: () =>
      import('./components/EntityAgentgateway').then(m => (
        <m.EntityAgentgatewayContent />
      )),
  },
});

const entityCard = EntityCardBlueprint.make({
  params: {
    filter: isAgentgatewayEntity,
    loader: () =>
      import('./components/EntityAgentgateway').then(m => (
        <m.EntityAgentgatewayCard />
      )),
  },
});

/**
 * Frontend plugin for agentgateway: an overview page of MCP servers, agents,
 * LLM providers and gateways, plus an entity tab and card for entities
 * created by the agentgateway catalog module.
 *
 * @public
 */
export const agentgatewayPlugin = createFrontendPlugin({
  pluginId: 'agentgateway',
  info: { packageJson: () => import('../package.json') },
  extensions: [agentgatewayApi, overviewPage, entityContent, entityCard],
  routes: {
    root: rootRouteRef,
  },
});
