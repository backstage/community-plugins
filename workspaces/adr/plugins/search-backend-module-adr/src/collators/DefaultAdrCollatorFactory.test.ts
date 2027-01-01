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
import { UrlReaderService } from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import { Entity } from '@backstage/catalog-model';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { ANNOTATION_ADR_LOCATION } from '@backstage-community/plugin-adr-common';
import { DefaultAdrCollatorFactory } from './DefaultAdrCollatorFactory';

const createEntity = (name: string, adrLocation: string): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name,
    namespace: 'default',
    annotations: {
      'backstage.io/source-location': `url:https://github.com/org/${name}/tree/main/`,
      [ANNOTATION_ADR_LOCATION]: adrLocation,
    },
  },
});

describe('DefaultAdrCollatorFactory', () => {
  it('indexes ADRs from the repository of each entity', async () => {
    const readTree = jest.fn(async () => ({
      etag: 'etag',
      files: async () => [
        {
          path: '0001-use-adrs.md',
          content: async () =>
            Buffer.from('# Use ADRs\n\n* Status: accepted\n\nSome decision'),
        },
      ],
      archive: jest.fn(),
      dir: jest.fn(),
    }));
    const reader = { readTree } as unknown as UrlReaderService;

    const factory = DefaultAdrCollatorFactory.fromConfig({
      auth: mockServices.auth(),
      cache: mockServices.cache.mock(),
      catalogClient: catalogServiceMock({
        entities: [
          createEntity('service', 'docs/adrs'),
          createEntity(
            'other-repo',
            'https://github.com/org/service/tree/main/docs/adrs',
          ),
        ],
      }),
      config: mockServices.rootConfig(),
      logger: mockServices.logger.mock(),
      reader,
    });

    const documents = [];
    for await (const document of await factory.getCollator()) {
      documents.push(document);
    }

    expect(readTree).toHaveBeenCalledTimes(1);
    expect(readTree).toHaveBeenCalledWith(
      'https://github.com/org/service/tree/main/docs/adrs',
      expect.anything(),
    );
    expect(documents).toEqual([
      expect.objectContaining({
        title: 'Use ADRs',
        entityRef: 'component:default/service',
        authorization: { resourceRef: 'component:default/service' },
      }),
    ]);
    expect(factory.visibilityPermission.name).toBe('catalog.entity.read');
  });
});
