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

import { screen } from '@testing-library/react';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { discoveryApiRef } from '@backstage/core-plugin-api';
import {
  ScmIntegrationsApi,
  scmIntegrationsApiRef,
} from '@backstage/integration-react';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { catalogApiRef, EntityProvider } from '@backstage/plugin-catalog-react';
import { adrApiRef } from '../../api';
import { rootRouteRef } from '../../routes';
import { EntityAdrContent } from './EntityAdrContent';

const entityRef = 'component:default/service';
const firstAdr = '0001-first-decision.md';
const secondAdr = '0002-second-decision.md';

const serviceEntity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'service',
    annotations: {
      'backstage.io/source-location':
        'url:https://gitlab.example.com/team/service/-/blob/main/catalog-info.yaml',
      'backstage.io/adr-location': 'docs/adr',
    },
  },
};

const renderContent = async (options: {
  entity: Entity;
  catalogEntities?: Entity[];
  query?: string;
}) => {
  const readAdr = jest.fn().mockResolvedValue({
    data: '# Decision\n\nArchitecture decision content.',
  });
  const listAdrs = jest.fn().mockResolvedValue({
    data: [
      { type: 'file', name: firstAdr, path: firstAdr },
      { type: 'file', name: secondAdr, path: secondAdr },
    ],
  });

  await renderInTestApp(
    <TestApiProvider
      apis={[
        [adrApiRef, { listAdrs, readAdr }],
        [
          catalogApiRef,
          {
            getEntityByRef: async (ref: string) =>
              options.catalogEntities?.find(e => stringifyEntityRef(e) === ref),
          },
        ],
        [discoveryApiRef, mockApis.discovery()],
        [
          scmIntegrationsApiRef,
          ScmIntegrationsApi.fromConfig(
            mockApis.config({
              data: {
                integrations: {
                  gitlab: [
                    {
                      host: 'gitlab.example.com',
                      apiBaseUrl: 'https://gitlab.example.com/api/v4',
                    },
                  ],
                },
              },
            }),
          ),
        ],
      ]}
    >
      <EntityProvider entity={options.entity}>
        <EntityAdrContent />
      </EntityProvider>
    </TestApiProvider>,
    {
      routeEntries: [`/adrs${options.query ?? ''}`],
      mountedRoutes: { '/adrs': rootRouteRef },
    },
  );

  return { listAdrs, readAdr };
};

describe('EntityAdrContent', () => {
  it.each([
    ['', firstAdr],
    ['?record=missing.md', firstAdr],
    [`?record=${secondAdr}`, secondAdr],
  ])(
    'reads only the selected markdown file when opening the tab with "%s"',
    async (query, selectedAdr) => {
      const { listAdrs, readAdr } = await renderContent({
        entity: serviceEntity,
        query,
      });

      expect(
        await screen.findByText('Architecture decision content.'),
      ).toBeInTheDocument();
      expect(listAdrs).toHaveBeenCalledWith(entityRef);
      expect(readAdr).toHaveBeenCalledTimes(1);
      expect(readAdr).toHaveBeenCalledWith(entityRef, selectedAdr);
    },
  );

  it('shows the ADRs of the entity referenced by the adr-entity annotation', async () => {
    const frontendEntity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'frontend',
        annotations: { 'backstage.io/adr-entity': entityRef },
      },
    };

    const { listAdrs, readAdr } = await renderContent({
      entity: frontendEntity,
      catalogEntities: [serviceEntity],
    });

    expect(
      await screen.findByText('Architecture decision content.'),
    ).toBeInTheDocument();
    expect(listAdrs).toHaveBeenCalledWith(entityRef);
    expect(readAdr).toHaveBeenCalledWith(entityRef, firstAdr);
  });

  it('shows an error when the referenced entity is not found', async () => {
    const { readAdr } = await renderContent({
      entity: {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: {
          name: 'frontend',
          annotations: { 'backstage.io/adr-entity': 'system:default/missing' },
        },
      },
    });

    expect(
      await screen.findByText(/Entity system:default\/missing not found/),
    ).toBeInTheDocument();
    expect(readAdr).not.toHaveBeenCalled();
  });
});
