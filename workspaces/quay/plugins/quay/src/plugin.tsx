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
  coreApis,
  createFrontendPlugin,
  FrontendPlugin,
} from '@backstage/frontend-plugin-api';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';

import { QuayApiClient, quayApiRef } from './api';
import { isQuayAvailable } from './lib/isQuayAvailable';
import { rootRouteRef, tagRouteRef } from './routes';
import { quayTranslationRef } from './translations/ref';

export const quayApi = ApiBlueprint.make({
  name: 'quay',
  params: defineParams =>
    defineParams({
      api: quayApiRef,
      deps: {
        discoveryApi: coreApis.discovery,
        configApi: coreApis.config,
        identityApi: coreApis.identity,
      },
      factory: ({ discoveryApi, configApi, identityApi }) =>
        QuayApiClient.fromConfig({ discoveryApi, configApi, identityApi }),
    }),
});

export const quayEntityContent = EntityContentBlueprint.make({
  name: 'quay',
  params: {
    path: '/quay',
    title: quayTranslationRef('tab.title'),
    group: 'development',
    routeRef: rootRouteRef,
    filter: isQuayAvailable,
    loader: async () => import('./components/Router').then(m => <m.Router />),
  },
});

/**
 * Quay plugin
 *
 * @public
 */
const plugin: FrontendPlugin = createFrontendPlugin({
  pluginId: 'quay',
  extensions: [quayApi, quayEntityContent],
  routes: {
    root: rootRouteRef,
    tag: tagRouteRef,
  },
});

export default plugin;
