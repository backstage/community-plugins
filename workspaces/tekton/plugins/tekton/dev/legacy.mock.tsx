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

import { Container, Header, PluginHeader } from '@backstage/ui';
import { createDevApp } from '@backstage/dev-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  kubernetesApiRef,
  kubernetesProxyApiRef,
  kubernetesAuthProvidersApiRef,
} from '@backstage/plugin-kubernetes-react';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import { mockApis, TestApiProvider } from '@backstage/test-utils';

import { tektonTranslations } from '../src/translations';
import { TektonCI, tektonPlugin } from '../src/legacy';
import {
  mockEntity,
  mockKubernetesAuthProviderApi,
  mockKubernetesClient,
  mockKubernetesProxyApi,
  mockPermissionApi,
  permissionDeniedMockEntity,
} from './mocks';

createDevApp()
  .addTranslationResource(tektonTranslations)
  .setAvailableLanguages(['en', 'de', 'es', 'fr', 'it', 'ja'])
  .addPage({
    element: (
      <TestApiProvider
        apis={[
          [kubernetesApiRef, mockKubernetesClient],
          [kubernetesProxyApiRef, mockKubernetesProxyApi],
          [permissionApiRef, mockPermissionApi],
          [kubernetesAuthProvidersApiRef, mockKubernetesAuthProviderApi],
        ]}
      >
        <EntityProvider entity={mockEntity}>
          <>
            <PluginHeader title="Catalog" />
            <Header
              title={mockEntity.metadata.name}
              tags={[{ label: 'Component' }, { label: 'service' }]}
              metadata={[{ label: 'Lifecycle', value: 'experimental' }]}
              tabs={[
                { id: 'overview', label: 'Overview', href: '/tekton' },
                {
                  id: 'cicd',
                  label: 'CI/CD',
                  href: '/tekton',
                },
              ]}
              activeTabId="cicd"
            />
            <Container>
              <TektonCI />
            </Container>
          </>
        </EntityProvider>
      </TestApiProvider>
    ),
    title: 'Tekton CI',
    path: '/tekton',
  })
  .addPage({
    element: (
      <TestApiProvider
        apis={[
          [kubernetesApiRef, mockKubernetesClient],
          [kubernetesProxyApiRef, mockKubernetesProxyApi],
          [
            permissionApiRef,
            mockApis.permission({ authorize: AuthorizeResult.DENY }),
          ],
          [kubernetesAuthProvidersApiRef, mockKubernetesAuthProviderApi],
        ]}
      >
        <EntityProvider entity={permissionDeniedMockEntity}>
          <>
            <PluginHeader title="Catalog" />
            <Header
              title={permissionDeniedMockEntity.metadata.name}
              tags={[{ label: 'Component' }, { label: 'service' }]}
              metadata={[{ label: 'Lifecycle', value: 'experimental' }]}
              tabs={[
                {
                  id: 'overview',
                  label: 'Overview',
                  href: '/missing-permissions',
                },
                {
                  id: 'cicd',
                  label: 'CI/CD',
                  href: '/missing-permissions',
                },
              ]}
              activeTabId="cicd"
            />
            <Container>
              <TektonCI />
            </Container>
          </>
        </EntityProvider>
      </TestApiProvider>
    ),
    title: 'Missing permissions',
    path: '/missing-permissions',
  })
  .registerPlugin(tektonPlugin)
  .render();
