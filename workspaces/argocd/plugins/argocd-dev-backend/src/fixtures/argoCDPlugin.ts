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
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { argocdPermissions } from '@backstage-community/plugin-argocd-common';

import { createFixtureArgoCDRouter } from './argoCDRouter';
import { FixtureArgoCDService } from './argoCDService';

/**
 * Fixture-backed Argo CD backend plugin for local / Playwright e2e.
 * Same plugin id as production so FE discovery resolves correctly.
 */
export const argocdFixturePlugin = createBackendPlugin({
  pluginId: 'backstage-community-argocd',
  register(env) {
    env.registerInit({
      deps: {
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
        permissions: coreServices.permissions,
        permissionsRegistry: coreServices.permissionsRegistry,
      },
      async init({ httpAuth, httpRouter, permissions, permissionsRegistry }) {
        permissionsRegistry.addPermissions(argocdPermissions);

        httpRouter.use(
          await createFixtureArgoCDRouter({
            httpAuth,
            permissions,
            service: new FixtureArgoCDService(),
          }),
        );
      },
    });
  },
});
