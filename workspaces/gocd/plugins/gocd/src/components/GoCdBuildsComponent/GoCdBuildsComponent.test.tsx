/*
 * Copyright 2021 The Backstage Authors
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
import { Entity } from '@backstage/catalog-model';
import { ConfigReader } from '@backstage/core-app-api';
import { ConfigApi } from '@backstage/core-plugin-api';
import { coreApis } from '@backstage/frontend-plugin-api';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { GoCdBuildsComponent } from './GoCdBuildsComponent';
import { gocdApiRef } from '../../plugin';
import { GoCdApi } from '../../api/gocdApi';

const mockApiClient: GoCdApi = {
  getPipelineHistory: jest.fn(async () => ({
    _links: { next: { href: 'some-href' } },
    pipelines: [],
  })),
};

describe('GoCdArtifactsComponent', () => {
  const configApi: ConfigApi = new ConfigReader({
    gocd: {
      baseUrl: 'gocd.baseurl.com',
    },
  });
  const entityValue = {
    entity: { metadata: { name: 'mock' }, kind: 'MockKind' } as Entity,
  };

  const renderComponent = () =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [gocdApiRef, mockApiClient],
          [coreApis.config, configApi],
        ]}
      >
        <EntityProvider entity={entityValue.entity}>
          <GoCdBuildsComponent />
        </EntityProvider>
      </TestApiProvider>,
    );

  it('should display an empty state if an app annotation is missing', async () => {
    const rendered = await renderComponent();

    expect(await rendered.findByText('Missing Annotation')).toBeInTheDocument();
  });

  it('should keep the pipeline select compact inside the header row', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'mock',
        annotations: {
          'gocd.org/pipelines': 'pipeline-a,pipeline-b',
          'backstage.io/source-location':
            'url:https://github.com/backstage/mock/tree/main/',
        },
      },
    } as Entity;

    const rendered = await renderInTestApp(
      <TestApiProvider
        apis={[
          [gocdApiRef, mockApiClient],
          [coreApis.config, configApi],
        ]}
      >
        <EntityProvider entity={entity}>
          <GoCdBuildsComponent />
        </EntityProvider>
      </TestApiProvider>,
    );

    const heading = await rendered.findByRole('heading', { name: 'mock' });
    const header = heading.parentElement!;
    const label = await rendered.findByText('Pipeline');
    const headerChild = Array.from(header.children).find(child =>
      child.contains(label),
    ) as HTMLElement;

    expect(headerChild).toBeDefined();
    expect(headerChild).not.toBe(label);
    expect(headerChild.style.minWidth).toBe('200px');
    expect(headerChild.querySelector('.bui-Select')).not.toBeNull();
    expect(header.querySelector(':scope > .bui-Select')).toBeNull();
  });
});
