/*
 * Copyright 2020 The Backstage Authors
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

import { techRadarApiRef } from './api';
import { DefaultTechRadarApi } from './defaultApi';
import {
  createPlugin,
  createRouteRef,
  createRoutableExtension,
  createApiFactory,
  discoveryApiRef,
  fetchApiRef,
  identityApiRef,
  createComponentExtension,
} from '@backstage/core-plugin-api';

import { techRadarManagementApiRef } from './managementApiRef';
import { TechRadarManagementClient } from './managementApi';

export const rootRouteRef = createRouteRef({
  id: 'tech-radar',
});

/**
 * Route for the radar index page listing every radar.
 *
 * @public
 */
export const techRadarIndexRouteRef = createRouteRef({
  id: 'tech-radar/index',
});

/**
 * Route for an individual radar's page; the `radarId` param selects it.
 *
 * @public
 */
export const techRadarDetailRouteRef = createRouteRef({
  id: 'tech-radar/detail',
  params: ['radarId'],
});

/**
 * Tech Radar plugin instance
 *
 * @public
 */
export const techRadarPlugin = createPlugin({
  id: 'tech-radar',
  routes: {
    root: rootRouteRef,
    index: techRadarIndexRouteRef,
    detail: techRadarDetailRouteRef,
  },
  apis: [
    createApiFactory({
      api: techRadarApiRef,
      deps: {
        identityApi: identityApiRef,
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory({ identityApi, discoveryApi, fetchApi }) {
        return new DefaultTechRadarApi({
          discoveryApi,
          fetchApi,
          identityApi,
        });
      },
    }),
    createApiFactory({
      api: techRadarManagementApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory({ discoveryApi, fetchApi }) {
        return new TechRadarManagementClient({ discoveryApi, fetchApi });
      },
    }),
  ],
});

/**
 * Main Tech Radar Page
 *
 * @remarks
 *
 * Uses {@link TechRadarPageProps} as props
 *
 * @public
 */
export const TechRadarPage = techRadarPlugin.provide(
  createRoutableExtension({
    name: 'TechRadarPage',
    component: () =>
      import('./components/TechRadarPage').then(m => m.TechRadarPage),
    mountPoint: rootRouteRef,
  }),
);

/**
 * Main Tech Radar Component
 *
 * @public
 */
export const TechRadarComponent = techRadarPlugin.provide(
  createComponentExtension({
    name: 'TechRadarComponent',
    component: {
      lazy: async () =>
        import('./components/TechRadarComponent').then(
          m => m.TechRadarComponent,
        ),
    },
  }),
);

/**
 * Page listing every available radar.
 *
 * @public
 */
export const TechRadarIndexPage = techRadarPlugin.provide(
  createRoutableExtension({
    name: 'TechRadarIndexPage',
    component: () =>
      import('./components/TechRadarIndexPage').then(m => m.TechRadarIndexPage),
    mountPoint: techRadarIndexRouteRef,
  }),
);

/**
 * Page for a single radar, selected by the `radarId` route param.
 *
 * @public
 */
export const TechRadarRadarPage = techRadarPlugin.provide(
  createRoutableExtension({
    name: 'TechRadarRadarPage',
    component: () =>
      import('./components/TechRadarRadarPage').then(m => m.TechRadarRadarPage),
    mountPoint: techRadarDetailRouteRef,
  }),
);
