/*
 * Copyright 2020 The Backstage Authors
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

import { Entity, RELATION_OWNED_BY } from '@backstage/catalog-model';
// eslint-disable-next-line @backstage/no-ui-css-imports-in-non-frontend
import '@backstage/ui/css/styles.css';
import { createDevApp } from '@backstage/dev-utils';
import {
  CatalogApi,
  catalogApiRef,
  EntityProvider,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { Grid } from '@backstage/ui';
import { EntityFossaCard, fossaPlugin } from '../src';
import { FindingSummary, FossaApi, fossaApiRef } from '../src/api';
import { FossaPage } from '../src/components/FossaPage';
import { FOSSA_PROJECT_NAME_ANNOTATION } from '../src/components/getProjectName';
import { Content, Header, Page } from '@backstage/core-components';
import {
  createPlugin,
  createRoutableExtension,
} from '@backstage/core-plugin-api';

// Mounts a placeholder entity page so entity links in the dev app resolve.
const DevEntityPage = createPlugin({ id: 'catalog' }).provide(
  createRoutableExtension({
    name: 'DevEntityPage',
    component: async () => () => <Header title="Entity page" />,
    mountPoint: entityRouteRef,
  }),
);

const entity = (name?: string) =>
  ({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      annotations: {
        [FOSSA_PROJECT_NAME_ANNOTATION]: name,
      },
      name: name ?? 'no-annotation',
    },
    relations: [
      {
        type: RELATION_OWNED_BY,
        targetRef: `group:default/${name}`,
      },
    ],
  } as Entity);

createDevApp()
  .registerPlugin(fossaPlugin)
  .registerApi({
    api: fossaApiRef,
    deps: {},
    factory: () =>
      ({
        getFindingSummary: async projectTitle => {
          switch (projectTitle) {
            case 'error':
              throw new Error('Error!');

            case 'never':
              return new Promise(() => {});

            case 'zero-deps':
              return {
                timestamp: new Date().toISOString(),
                issueCount: 0,
                dependencyCount: 0,
                projectDefaultBranch: 'master',
                projectUrl: `/#${projectTitle}`,
              };

            case 'issues':
              return {
                timestamp: new Date().toISOString(),
                issueCount: 5,
                dependencyCount: 100,
                projectDefaultBranch: 'develop',
                projectUrl: `/#${projectTitle}`,
              };

            case 'no-issues':
              return {
                timestamp: new Date().toISOString(),
                issueCount: 0,
                dependencyCount: 150,
                projectDefaultBranch: 'feat/fossa',
                projectUrl: `/#${projectTitle}`,
              };

            default:
              return undefined;
          }
        },
        getFindingSummaries: async () => {
          await new Promise(r => setTimeout(r, 1000));

          return new Map<string, FindingSummary>([
            [
              'zero-deps',
              {
                timestamp: '2000-01-01T00:00:00Z',
                projectUrl: '',
                projectDefaultBranch: 'master',
                issueCount: 0,
                dependencyCount: 0,
              },
            ],
            [
              'issues',
              {
                timestamp: '2001-01-01T00:00:00Z',
                projectUrl: '',
                projectDefaultBranch: 'develop',
                issueCount: 10,
                dependencyCount: 15,
              },
            ],
            [
              'no-issues',
              {
                timestamp: '2002-01-01T00:00:00Z',
                projectUrl: '',
                projectDefaultBranch: 'master',
                issueCount: 0,
                dependencyCount: 5,
              },
            ],
          ]);
        },
      } as FossaApi),
  })
  .registerApi({
    api: catalogApiRef,
    deps: {},
    factory: () =>
      ({
        getEntities: async () => {
          await new Promise(r => setTimeout(r, 1000));

          return {
            items: [
              entity('no-fossa'),
              entity('zero-deps'),
              entity('issues'),
              entity('no-issues'),
            ],
          };
        },
      } as Partial<CatalogApi> as any),
  })
  .addPage({
    title: 'Entity Content',
    element: (
      <Page themeId="home">
        <Header title="Fossa" />
        <Content>
          <Grid.Root columns={{ initial: '1', sm: '2', md: '3' }} gap="4">
            <Grid.Item>
              <EntityProvider entity={entity('empty')}>
                <EntityFossaCard />
              </EntityProvider>
            </Grid.Item>
            <Grid.Item>
              <EntityProvider entity={entity('error')}>
                <EntityFossaCard />
              </EntityProvider>
            </Grid.Item>
            <Grid.Item>
              <EntityProvider entity={entity('never')}>
                <EntityFossaCard />
              </EntityProvider>
            </Grid.Item>
            <Grid.Item>
              <EntityProvider entity={entity('zero-deps')}>
                <EntityFossaCard />
              </EntityProvider>
            </Grid.Item>
            <Grid.Item>
              <EntityProvider entity={entity('issues')}>
                <EntityFossaCard />
              </EntityProvider>
            </Grid.Item>
            <Grid.Item>
              <EntityProvider entity={entity('no-issues')}>
                <EntityFossaCard />
              </EntityProvider>
            </Grid.Item>
            <Grid.Item colSpan={{ initial: '1', sm: '2', md: '3' }}>
              <EntityProvider entity={entity(undefined)}>
                <EntityFossaCard />
              </EntityProvider>
            </Grid.Item>
          </Grid.Root>
        </Content>
      </Page>
    ),
  })
  .addPage({
    title: 'Catalog Overview',
    element: <FossaPage />,
  })
  .addPage({
    path: '/catalog/:namespace/:kind/:name',
    element: <DevEntityPage />,
  })
  .render();
