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
  createRouteRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import {
  EntityCardBlueprint,
  EntityContentBlueprint,
} from '@backstage/plugin-catalog-react/alpha';

import { OcmApiClient, OcmApiRef } from './api';
import { OcmIcon } from './icons/OcmIcon';
import { isOcmAvailable } from './isOcmAvailable';

const rootRouteRef = createRouteRef();

/**
 * OCM API for communicating with the OCM backend.
 *
 * @public
 */
export const ocmApi = ApiBlueprint.make({
  name: 'ocm-api',
  params: defineParams =>
    defineParams({
      api: OcmApiRef,
      deps: {
        fetchApi: coreApis.fetch,
      },
      factory: ({ fetchApi }) => new OcmApiClient({ fetchApi }),
    }),
});

/**
 * Clusters overview page.
 *
 * @public
 */
export const ocmPage = PageBlueprint.make({
  params: {
    path: '/ocm',
    title: 'Clusters',
    icon: <OcmIcon />,
    routeRef: rootRouteRef,
    loader: () =>
      import('./components/ClusterStatusPage').then(m => (
        <m.NfsClusterStatusPage />
      )),
  },
});

/**
 * Entity page tab with OCM cluster status details.
 *
 * @public
 */
export const ocmClusterStatusEntityContent = EntityContentBlueprint.make({
  name: 'cluster-status',
  params: {
    path: 'status',
    title: 'Cluster status',
    group: 'observability',
    filter: isOcmAvailable,
    loader: () =>
      import('./components/ClusterStatusEntityContent').then(m => (
        <m.ClusterStatusEntityContent />
      )),
  },
});

/**
 * Entity card showing OCM cluster info.
 *
 * @public
 */
export const ocmClusterInfoCard = EntityCardBlueprint.make({
  name: 'cluster-info',
  disabled: true,
  params: {
    filter: isOcmAvailable,
    type: 'content',
    loader: () =>
      import('./components/ClusterInfoCard').then(m => <m.ClusterInfoCard />),
  },
});

/**
 * Entity card showing available resources on an OCM cluster.
 *
 * @public
 */
export const ocmClusterAvailableResourcesCard = EntityCardBlueprint.make({
  name: 'cluster-available-resources',
  disabled: true,
  params: {
    filter: isOcmAvailable,
    type: 'content',
    loader: () =>
      import('./components/ClusterAvailableResourcesCard').then(m => (
        <m.ClusterAvailableResourcesCard />
      )),
  },
});

/**
 * Open Cluster Management plugin for the New Frontend System.
 *
 * @public
 */
export default createFrontendPlugin({
  pluginId: 'ocm',
  info: { packageJson: () => import('../package.json') },
  extensions: [
    ocmApi,
    ocmPage,
    ocmClusterStatusEntityContent,
    ocmClusterInfoCard,
    ocmClusterAvailableResourcesCard,
  ],
  routes: {
    root: rootRouteRef,
  },
});
