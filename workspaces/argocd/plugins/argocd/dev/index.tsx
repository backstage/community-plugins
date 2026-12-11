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

/**
 * New Frontend System full-stack harness for the Argo CD plugin.
 * Talks to argocd-dev-backend on :7007 (fixture Argo CD + kubernetes).
 * For in-browser mocks without a backend, use `yarn start:mock`.
 */

import '@backstage/cli/asset-types';
// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

import ReactDOM from 'react-dom/client';

import { createApp } from '@backstage/frontend-defaults';
import { SignInPage } from '@backstage/core-components';
import {
  ApiBlueprint,
  configApiRef,
  createFrontendModule,
  discoveryApiRef,
  identityApiRef,
  pluginHeaderActionsApiRef,
} from '@backstage/frontend-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import kubernetesPlugin from '@backstage/plugin-kubernetes/alpha';
import {
  IdentityPermissionApi,
  permissionApiRef,
} from '@backstage/plugin-permission-react';
import userSettingsPlugin from '@backstage/plugin-user-settings/alpha';

import argocdPlugin from '../src/plugin';
import argocdTranslationsModule from '../src/translations';
import { devSidebarContent } from './shared';

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props =>
      (
        <SignInPage
          {...props}
          title="Select a sign-in method"
          align="center"
          providers={['guest']}
        />
      ),
  },
});

const appDevModule = createFrontendModule({
  pluginId: 'app',
  extensions: [
    ApiBlueprint.make({
      name: 'permission',
      params: defineParams =>
        defineParams({
          api: permissionApiRef,
          deps: {
            config: configApiRef,
            discovery: discoveryApiRef,
            identity: identityApiRef,
          },
          factory: ({ config, discovery, identity }) =>
            IdentityPermissionApi.create({ config, discovery, identity }),
        }),
    }),
    ApiBlueprint.make({
      name: 'plugin-header-actions',
      params: defineParams =>
        defineParams({
          api: pluginHeaderActionsApiRef,
          deps: {},
          factory: () => ({
            getPluginHeaderActions: () => [],
          }),
        }),
    }),
  ],
});

const devNavModule = createFrontendModule({
  pluginId: 'app',
  extensions: [devSidebarContent, signInPage],
});

const app = createApp({
  features: [
    devNavModule,
    appDevModule,
    catalogPlugin,
    kubernetesPlugin,
    userSettingsPlugin,
    argocdPlugin,
    argocdTranslationsModule,
  ],
});

if (window.location.pathname === '/') {
  window.location.replace('/catalog');
}

ReactDOM.createRoot(document.getElementById('root')!).render(app.createRoot());
