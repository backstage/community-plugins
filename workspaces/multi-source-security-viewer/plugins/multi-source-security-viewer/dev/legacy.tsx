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
// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

import { createDevApp } from '@backstage/dev-utils';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import { mockApis, TestApiProvider } from '@backstage/test-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { Container, Header, PluginHeader } from '@backstage/ui';
import {
  EntityMultiCIPipelinesContent,
  multiSourceSecurityViewerPlugin,
} from '../src/legacy';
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

createDevApp()
  .addPage({
    element: (
      <TestApiProvider
        apis={[
          [mssvJenkinsApiRef, new MockMssvJenkinsApiClient()],
          [mssvGithubActionsApiRef, new MockMssvGithubActionsApiClient()],
          [mssvGitlabCIApiRef, new MockMssvGitlabCIApiClient()],
          [mssvAzureDevopsApiRef, new MockMssvAzureDevopsClient()],
          [permissionApiRef, mockApis.permission()],
        ]}
      >
        <EntityProvider entity={mockEntity}>
          <>
            <PluginHeader title="Catalog" />
            <Header
              title="demo-service"
              tags={[{ label: 'Component' }, { label: 'service' }]}
              metadata={[{ label: 'Lifecycle', value: 'experimental' }]}
              tabs={[
                { id: 'overview', label: 'Overview', href: '/mssv' },
                {
                  id: 'multi-source-security-viewer',
                  label: 'CI/CD Security',
                  href: '/mssv',
                },
              ]}
              activeTabId="multi-source-security-viewer"
            />
            <Container>
              <EntityMultiCIPipelinesContent />
            </Container>
          </>
        </EntityProvider>
      </TestApiProvider>
    ),
    title: 'Multi Source Security Viewer',
    path: '/mssv',
  })
  .registerPlugin(multiSourceSecurityViewerPlugin)
  .render();
