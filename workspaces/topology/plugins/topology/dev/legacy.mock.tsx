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
 * Legacy frontend system dev mode for the Topology plugin (mock data).
 */

import { createDevApp } from '@backstage/dev-utils';
import { FullPage, PluginHeader } from '@backstage/ui';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { mockApis, TestApiProvider } from '@backstage/test-utils';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import {
  kubernetesApiRef,
  kubernetesAuthProvidersApiRef,
} from '@backstage/plugin-kubernetes-react';
import { TopologyPage, topologyPlugin } from '../src/legacy';
import { topologyTranslations } from '../src/translations';
import {
  mockEntity,
  mockKubernetesAuthProviderApi,
  mockKubernetesClient,
  permissionDeniedMockEntity,
} from './mocks';

createDevApp()
  .registerPlugin(topologyPlugin)
  .addTranslationResource(topologyTranslations)
  .setAvailableLanguages(['en', 'de', 'fr', 'it', 'es', 'ja'])
  .setDefaultLanguage('en')
  .addPage({
    element: (
      <TestApiProvider
        apis={[
          [kubernetesApiRef, mockKubernetesClient],
          [kubernetesAuthProvidersApiRef, mockKubernetesAuthProviderApi],
          [permissionApiRef, mockApis.permission()],
        ]}
      >
        <EntityProvider entity={mockEntity}>
          <>
            <PluginHeader
              title={mockEntity.metadata.name}
              tabs={[{ id: 'topology', label: 'Topology', href: '/topology' }]}
            />
            <FullPage>
              <TopologyPage />
            </FullPage>
          </>
        </EntityProvider>
      </TestApiProvider>
    ),
    title: 'Topology',
    path: '/topology',
  })
  .addPage({
    element: (
      <TestApiProvider
        apis={[
          [kubernetesApiRef, mockKubernetesClient],
          [kubernetesAuthProvidersApiRef, mockKubernetesAuthProviderApi],
          [
            permissionApiRef,
            mockApis.permission({ authorize: AuthorizeResult.DENY }),
          ],
        ]}
      >
        <EntityProvider entity={permissionDeniedMockEntity}>
          <>
            <PluginHeader
              title={permissionDeniedMockEntity.metadata.name}
              tabs={[
                {
                  id: 'topology',
                  label: 'Topology',
                  href: '/missing-permissions',
                },
              ]}
            />
            <FullPage>
              <TopologyPage />
            </FullPage>
          </>
        </EntityProvider>
      </TestApiProvider>
    ),
    title: 'Missing permissions',
    path: '/missing-permissions',
  })
  .render();
