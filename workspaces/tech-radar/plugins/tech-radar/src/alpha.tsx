/*
 * Copyright 2023 The Backstage Authors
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
  discoveryApiRef,
  fetchApiRef,
  identityApiRef,
} from '@backstage/core-plugin-api';
import {
  ApiBlueprint,
  PageBlueprint,
  createFrontendPlugin,
} from '@backstage/frontend-plugin-api';
import { z } from 'zod';
import { techRadarApiRef } from './api';
import { DefaultTechRadarApi } from './defaultApi';
import { techRadarManagementApiRef } from './managementApiRef';
import { TechRadarManagementClient } from './managementApi';
import {
  compatWrapper,
  convertLegacyRouteRef,
  convertLegacyRouteRefs,
} from '@backstage/core-compat-api';
import { RiRadarLine } from '@remixicon/react';

const MapIcon = () => <RiRadarLine />;
import {
  rootRouteRef,
  techRadarIndexRouteRef,
  techRadarDetailRouteRef,
} from './plugin';

/** @alpha */
export const techRadarPage = PageBlueprint.makeWithOverrides({
  configSchema: {
    pageTitle: z.string().default('Company Radar'),
    id: z.string().optional(),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      path: '/tech-radar',
      title: 'Tech Radar',
      icon: <MapIcon />,
      routeRef: convertLegacyRouteRef(rootRouteRef),
      loader: async () =>
        import('./components/TechRadarPage').then(m =>
          compatWrapper(
            <m.TechRadarPageContent
              pageTitle={config.pageTitle}
              id={config.id}
            />,
          ),
        ),
    });
  },
});

/** @alpha */
export const techRadarIndexPage = PageBlueprint.makeWithOverrides({
  name: 'tech-radar-index',
  configSchema: {
    pageTitle: z.string().default('Tech Radar'),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      path: '/tech-radar',
      title: config.pageTitle,
      icon: <MapIcon />,
      routeRef: convertLegacyRouteRef(techRadarIndexRouteRef),
      loader: async () =>
        import('./components/TechRadarIndexPage').then(m =>
          compatWrapper(<m.TechRadarIndexPage />),
        ),
    });
  },
});

/** @alpha */
export const techRadarDetailPage = PageBlueprint.makeWithOverrides({
  name: 'tech-radar-detail',
  configSchema: {
    pageTitle: z.string().default('Tech Radar'),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      path: '/tech-radar/:radarId',
      title: config.pageTitle,
      icon: <MapIcon />,
      routeRef: convertLegacyRouteRef(techRadarDetailRouteRef),
      loader: async () =>
        import('./components/TechRadarRadarPage').then(m =>
          compatWrapper(<m.TechRadarRadarPage />),
        ),
    });
  },
});

/** @alpha */
export const techRadarApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: techRadarApiRef,
      deps: {
        identityApi: identityApiRef,
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory: ({ identityApi, discoveryApi, fetchApi }) => {
        return new DefaultTechRadarApi({
          discoveryApi,
          fetchApi,
          identityApi,
        });
      },
    }),
});

/** @alpha */
export const techRadarManagementApi = ApiBlueprint.make({
  name: 'management',
  params: defineParams =>
    defineParams({
      api: techRadarManagementApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory: ({ discoveryApi, fetchApi }) => {
        return new TechRadarManagementClient({ discoveryApi, fetchApi });
      },
    }),
});

/** @alpha */
export default createFrontendPlugin({
  pluginId: 'tech-radar',
  extensions: [
    techRadarIndexPage,
    techRadarDetailPage,
    techRadarApi,
    techRadarManagementApi,
  ],
  routes: convertLegacyRouteRefs({
    root: rootRouteRef,
  }),
});
