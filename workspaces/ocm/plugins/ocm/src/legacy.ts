/*
 * Copyright 2024 The Backstage Authors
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
  createComponentExtension,
  createPlugin,
  createRoutableExtension,
  createRouteRef,
} from '@backstage/core-plugin-api';
import { coreApis, createApiFactory } from '@backstage/frontend-plugin-api';

import { OcmApiClient, OcmApiRef } from './api';

const rootRouteRef = createRouteRef({
  id: 'ocm',
});

/**
 * Legacy OCM plugin for the old frontend system.
 *
 * @public
 */
export const ocmPlugin = createPlugin({
  id: 'ocm',
  routes: {
    root: rootRouteRef,
  },
  apis: [
    createApiFactory({
      api: OcmApiRef,
      deps: {
        fetchApi: coreApis.fetch,
      },
      factory: ({ fetchApi }) => new OcmApiClient({ fetchApi }),
    }),
  ],
});

/**
 * Legacy OCM clusters page.
 *
 * @public
 */
export const OcmPage = ocmPlugin.provide(
  createRoutableExtension({
    name: 'OcmPage',
    component: () =>
      import('./components/ClusterStatusPage').then(m => m.ClusterStatusPage),
    mountPoint: rootRouteRef,
  }),
);

/**
 * Legacy OCM available resource card.
 *
 * @public
 */
export const ClusterAvailableResourcesCard = ocmPlugin.provide(
  createComponentExtension({
    name: 'ClusterAvailableResourcesCard',
    component: {
      lazy: () =>
        import('./components/ClusterAvailableResourcesCard').then(
          m => m.ClusterAvailableResourcesCard,
        ),
    },
  }),
);

/**
 * Legacy OCM cluster info card.
 *
 * @public
 */
export const ClusterInfoCard = ocmPlugin.provide(
  createComponentExtension({
    name: 'ClusterInfoCard',
    component: {
      lazy: () =>
        import('./components/ClusterInfoCard').then(m => m.ClusterInfoCard),
    },
  }),
);

/**
 * Legacy OCM icon.
 *
 * @public
 */
export const OcmIcon: () => JSX.Element = ocmPlugin.provide(
  createComponentExtension({
    name: 'OcmIcon',
    component: {
      lazy: () => import('./icons/OcmIcon').then(m => m.OcmIcon),
    },
  }),
);
