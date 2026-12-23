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

import ReactDOM from 'react-dom/client';

// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

import { createApp } from '@backstage/frontend-defaults';
import {
  ApiBlueprint,
  coreApis,
  createFrontendModule,
} from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import userSettingsPlugin from '@backstage/plugin-user-settings/alpha';

import mssvPlugin from '../src/plugin';
import multiSourceSecurityViewerTranslationsModule from '../src/translations';
import { mockEntity } from '../src/__fixtures__/entity';
import { mssvJenkinsApiRef } from '../src/api/jenkins';
import { mssvGithubActionsApiRef } from '../src/api/github';
import { mssvGitlabCIApiRef } from '../src/api/gitlab';
import { mssvAzureDevopsApiRef } from '../src/api/azure';
import {
  MockMssvAzureDevopsClient,
  MockMssvGithubActionsApiClient,
  MockMssvGitlabCIApiClient,
  MockMssvJenkinsApiClient,
} from './fixtures/mockClients';
import { createDevAppLanguageApi, devSidebarContent } from './shared';

const mssvDevModule = createFrontendModule({
  pluginId: 'multi-source-security-viewer',
  extensions: [
    ApiBlueprint.make({
      name: 'mssv-jenkins-mock',
      params: defineParams =>
        defineParams({
          api: mssvJenkinsApiRef,
          deps: {},
          factory: () => new MockMssvJenkinsApiClient(),
        }),
    }),
    ApiBlueprint.make({
      name: 'mssv-github-actions-mock',
      params: defineParams =>
        defineParams({
          api: mssvGithubActionsApiRef,
          deps: {},
          factory: () => new MockMssvGithubActionsApiClient(),
        }),
    }),
    ApiBlueprint.make({
      name: 'mssv-gitlab-ci-mock',
      params: defineParams =>
        defineParams({
          api: mssvGitlabCIApiRef,
          deps: {},
          factory: () => new MockMssvGitlabCIApiClient(),
        }),
    }),
    ApiBlueprint.make({
      name: 'mssv-azure-devops-mock',
      params: defineParams =>
        defineParams({
          api: mssvAzureDevopsApiRef,
          deps: {},
          factory: () => new MockMssvAzureDevopsClient(),
        }),
    }),
  ],
});

const catalogDevModule = createFrontendModule({
  pluginId: 'catalog',
  extensions: [
    ApiBlueprint.make({
      name: 'catalog-mock',
      params: defineParams =>
        defineParams({
          api: catalogApiRef,
          deps: {},
          factory: () =>
            catalogApiMock({
              entities: [mockEntity],
            }),
        }),
    }),
  ],
});

const appDevModule = createFrontendModule({
  pluginId: 'app',
  extensions: [
    ApiBlueprint.make({
      name: 'app-language',
      params: defineParams =>
        defineParams({
          api: coreApis.appLanguage,
          deps: {},
          factory: () => createDevAppLanguageApi(),
        }),
    }),
  ],
});

const devNavModule = createFrontendModule({
  pluginId: 'app',
  extensions: [devSidebarContent],
});

const app = createApp({
  features: [
    catalogPlugin,
    userSettingsPlugin,
    mssvPlugin,
    mssvDevModule,
    catalogDevModule,
    multiSourceSecurityViewerTranslationsModule,
    appDevModule,
    devNavModule,
  ],
});

ReactDOM.createRoot(document.getElementById('root')!).render(app.createRoot());
