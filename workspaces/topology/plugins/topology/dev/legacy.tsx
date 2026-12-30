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
 * Legacy frontend system — full-stack (real catalog/kubernetes APIs → backend).
 * For UI-only mocks use `yarn start:legacy:mock`.
 */
// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';

import { Container, Header, PluginHeader } from '@backstage/ui';
import { createDevApp } from '@backstage/dev-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  CatalogEntityPage,
  CatalogIndexPage,
  catalogPlugin,
  EntityLayout,
} from '@backstage/plugin-catalog';
import {
  EntityKubernetesContent,
  isKubernetesAvailable,
  kubernetesPlugin,
} from '@backstage/plugin-kubernetes';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import { mockApis, TestApiProvider } from '@backstage/test-utils';

import { topologyPlugin, TopologyPage } from '../src/legacy';
import { topologyTranslations } from '../src/translations';
import { mockEntity, permissionDeniedMockEntity } from './mocks';

createDevApp()
  .registerPlugin(kubernetesPlugin)
  .registerPlugin(catalogPlugin)
  .registerPlugin(topologyPlugin)
  .addTranslationResource(topologyTranslations)
  .setAvailableLanguages(['en', 'de', 'fr', 'it', 'es', 'ja'])
  .setDefaultLanguage('en')
  .addPage({
    path: '/catalog',
    title: 'Catalog',
    element: <CatalogIndexPage />,
  })
  .addPage({
    path: '/catalog/:namespace/:kind/:name',
    element: <CatalogEntityPage />,
    children: (
      <EntityLayout>
        <EntityLayout.Route path="/topology" title="Topology">
          <TopologyPage />
        </EntityLayout.Route>
        <EntityLayout.Route
          path="/kubernetes"
          title="Kubernetes"
          if={e => isKubernetesAvailable(e)}
        >
          <EntityKubernetesContent />
        </EntityLayout.Route>
      </EntityLayout>
    ),
  })
  .addPage({
    element: (
      <EntityProvider entity={mockEntity}>
        <>
          <PluginHeader title="Catalog" />
          <Header
            title={mockEntity.metadata.name}
            tags={[{ label: 'Component' }, { label: 'service' }]}
            metadata={[{ label: 'Lifecycle', value: 'experimental' }]}
            tabs={[
              { id: 'overview', label: 'Overview', href: '/topology' },
              {
                id: 'topology',
                label: 'Topology',
                href: '/topology',
              },
            ]}
            activeTabId="topology"
          />
          <Container>
            <TopologyPage />
          </Container>
        </>
      </EntityProvider>
    ),
    title: 'Topology',
    path: '/topology',
  })
  .addPage({
    // Justified remaining mock: allow-all backend cannot deny kubernetes
    // permissions; this page only covers the permission alert UI.
    element: (
      <TestApiProvider
        apis={[
          [
            permissionApiRef,
            mockApis.permission({ authorize: AuthorizeResult.DENY }),
          ],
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
                  id: 'topology',
                  label: 'Topology',
                  href: '/missing-permissions',
                },
              ]}
              activeTabId="topology"
            />
            <Container>
              <TopologyPage />
            </Container>
          </>
        </EntityProvider>
      </TestApiProvider>
    ),
    title: 'Missing permissions',
    path: '/missing-permissions',
  })
  .render();
