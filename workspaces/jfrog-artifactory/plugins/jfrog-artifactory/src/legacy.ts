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

/**
 * Legacy frontend system API surface for the JFrog Artifactory plugin.
 *
 * @packageDocumentation
 */
import {
  createApiFactory,
  createComponentExtension,
  createPlugin,
} from '@backstage/core-plugin-api';

import { coreApis } from '@backstage/frontend-plugin-api';

import { JFrogArtifactoryApiClient, jfrogArtifactoryApiRef } from './api';
import { isJFrogArtifactoryAvailable } from './isJFrogArtifactoryAvailable';

/**
 * JFrog Artifactory plugin (legacy frontend system)
 *
 * @public
 * @remarks Prefer the default export from the package root for the new frontend system.
 */
export const jfrogArtifactoryPlugin = createPlugin({
  id: 'jfrog-artifactory',
  apis: [
    createApiFactory({
      api: jfrogArtifactoryApiRef,
      deps: {
        discoveryApi: coreApis.discovery,
        configApi: coreApis.config,
        identityApi: coreApis.identity,
      },
      factory: ({ discoveryApi, configApi, identityApi }) =>
        new JFrogArtifactoryApiClient({ discoveryApi, configApi, identityApi }),
    }),
  ],
});

/**
 * JFrog Artifactory catalog entity tab (legacy frontend system)
 *
 * @public
 * @remarks Prefer the default export from the package root for the new frontend system.
 */
export const JFrogArtifactoryEntityTab = jfrogArtifactoryPlugin.provide(
  createComponentExtension({
    name: 'JFrogArtifactoryEntityTab',
    component: {
      lazy: () =>
        import('./components/JFrogArtifactoryEntityTab').then(
          m => m.JFrogArtifactoryEntityTab,
        ),
    },
  }),
);

/**
 * Same JFrog Artifactory catalog entity tab as `JFrogArtifactoryEntityTab` (legacy frontend system)
 *
 * @public
 * @remarks Prefer the default export from the package root for the new frontend system.
 * @deprecated Please use `JfrogArtifactoryEntityTab` instead.
 */
export const JfrogArtifactoryPage = JFrogArtifactoryEntityTab;

export { isJFrogArtifactoryAvailable } from './isJFrogArtifactoryAvailable';

/**
 * @public
 * @deprecated Please use `isJFrogArtifactoryAvailable` instead.
 */
export const isJfrogArtifactoryAvailable = isJFrogArtifactoryAvailable;
