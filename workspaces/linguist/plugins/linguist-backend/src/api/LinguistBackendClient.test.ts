/*
 * Copyright 2023 The Backstage Authors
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

import {
  UrlReaderService,
  UrlReaderServiceReadTreeResponse,
} from '@backstage/backend-plugin-api';
import { CatalogApi } from '@backstage/catalog-client';
import { Results } from 'linguist-js/dist/types';
import { DateTime } from 'luxon';
import { LinguistBackendStore } from '../db';
import { kindOrDefault, LinguistBackendClient } from './LinguistBackendClient';
import fs from 'fs-extra';
import { LINGUIST_ANNOTATION } from '@backstage-community/plugin-linguist-common';
import { mockServices } from '@backstage/backend-test-utils';
import { MetricsService } from '@backstage/backend-plugin-api/alpha';

const linguistResultMock = Promise.resolve({
  files: {
    count: 4,
    bytes: 6010,
    results: {
      '/src/index.ts': 'TypeScript',
      '/src/cli.js': 'JavaScript',
      '/readme.md': 'Markdown',
      '/no-lang': null,
    },
    alternatives: {
      '~/alternatives.asc': ['AsciiDoc', 'Public Key'],
    },
  },
  languages: {
    count: 3,
    bytes: 6000,
    results: {
      JavaScript: { type: 'programming', bytes: 1000, color: '#f1e05a' },
      TypeScript: { type: 'programming', bytes: 2000, color: '#2b7489' },
      Markdown: { type: 'prose', bytes: 3000, color: '#083fa1' },
    },
  },
  unknown: {
    count: 1,
    bytes: 10,
    filenames: {
      'no-lang': 10,
    },
    extensions: {},
  },
} as Results);

describe('kindOrDefault', () => {
  it('should return default kind when undefined', () => {
    expect(kindOrDefault()).toEqual(['API', 'Component', 'Template']);
  });
  it('should return the default kind when empty', () => {
    expect(kindOrDefault([])).toEqual(['API', 'Component', 'Template']);
  });
  it('should return provided kind when not empty', () => {
    expect(kindOrDefault(['API'])).toEqual(['API']);
  });
});

describe('Linguist backend API', () => {
  const logger = mockServices.logger.mock();

  const store: jest.Mocked<LinguistBackendStore> = {
    insertEntityResults: jest.fn(),
    insertNewEntity: jest.fn(),
    markEntityProcessed: jest.fn(),
    getEntityResults: jest.fn(),
    getProcessedEntities: jest.fn(),
    getUnprocessedEntities: jest.fn(),
    getAllEntities: jest.fn(),
    deleteEntity: jest.fn(),
  };

  const urlReader: jest.Mocked<UrlReaderService> = {
    readTree: jest.fn(),
    search: jest.fn(),
    readUrl: jest.fn(),
  };

  const catalogApi: jest.Mocked<CatalogApi> = {
    getEntities: jest.fn(),
    getEntityByRef: jest.fn(),
  } as any;

  const api = new LinguistBackendClient(
    logger,
    store,
    urlReader,
    mockServices.auth(),
    catalogApi,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    // Skip the retry backoff
    jest.spyOn(global, 'setTimeout').mockImplementation(((
      callback: () => void,
    ) => {
      callback();
      return 0;
    }) as unknown as typeof setTimeout);
  });

  it('should get languages for an entity', async () => {
    store.getEntityResults.mockResolvedValue({
      languageCount: 1,
      totalBytes: 2205,
      processedDate: '2023-02-15T20:10:21.378Z',
      breakdown: [
        {
          name: 'YAML',
          percentage: 100,
          bytes: 2205,
          type: 'data',
          color: '#cb171e',
        },
      ],
    });

    const entityRef = 'template:default/create-react-app-template';
    const languages = await api.getEntityLanguages(entityRef);
    expect(languages).toEqual({
      languageCount: 1,
      totalBytes: 2205,
      processedDate: '2023-02-15T20:10:21.378Z',
      breakdown: [
        {
          name: 'YAML',
          percentage: 100,
          bytes: 2205,
          type: 'data',
          color: '#cb171e',
        },
      ],
    });
  });

  it('should synchronize entities with catalog efficiently - add new and remove stale', async () => {
    const catalogEntities = [
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-one' },
        kind: 'Component',
      },
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-two' },
        kind: 'Component',
      },
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-three' },
        kind: 'Component',
      },
    ];

    catalogApi.getEntities.mockResolvedValue({ items: catalogEntities });

    store.getAllEntities.mockResolvedValue([
      'component:default/service-one', // exists in both (keep)
      'component:default/stale-service', // only in store (remove)
    ]);

    await api.synchronizeEntitiesWithCatalog();

    // Should add 2 new entities (service-two, service-three)
    expect(store.insertNewEntity).toHaveBeenCalledTimes(2);
    expect(store.insertNewEntity).toHaveBeenCalledWith(
      'component:default/service-two',
    );
    expect(store.insertNewEntity).toHaveBeenCalledWith(
      'component:default/service-three',
    );

    // Should remove 1 stale entity
    expect(store.deleteEntity).toHaveBeenCalledTimes(1);
    expect(store.deleteEntity).toHaveBeenCalledWith(
      'component:default/stale-service',
    );

    // Should only make 1 catalog API call (not N+1)
    expect(catalogApi.getEntities).toHaveBeenCalledTimes(1);
    expect(catalogApi.getEntityByRef).not.toHaveBeenCalled();
  });

  it('should synchronize entities with catalog - no changes needed', async () => {
    const catalogEntities = [
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-one' },
        kind: 'Component',
      },
    ];

    catalogApi.getEntities.mockResolvedValue({ items: catalogEntities });
    store.getAllEntities.mockResolvedValue(['component:default/service-one']);

    await api.synchronizeEntitiesWithCatalog();

    // Should not add or remove any entities
    expect(store.insertNewEntity).not.toHaveBeenCalled();
    expect(store.deleteEntity).not.toHaveBeenCalled();
  });

  it('should insert new entities sequentially with max concurrency of 1', async () => {
    const catalogEntities = [
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-one' },
        kind: 'Component',
      },
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-two' },
        kind: 'Component',
      },
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-three' },
        kind: 'Component',
      },
    ];

    catalogApi.getEntities.mockResolvedValue({ items: catalogEntities });
    store.getAllEntities.mockResolvedValue([]);

    let inFlight = 0;
    let maxInFlight = 0;
    store.insertNewEntity.mockImplementation(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      // Yield to the event loop so overlapping inserts would be observed here
      await Promise.resolve();
      inFlight -= 1;
    });

    await api.synchronizeEntitiesWithCatalog();

    // Sequential inserts never overlap, so only one is ever in flight
    expect(maxInFlight).toEqual(1);

    // Each of the three new entities is inserted exactly once
    expect(store.insertNewEntity).toHaveBeenCalledTimes(3);
    expect(store.insertNewEntity).toHaveBeenCalledWith(
      'component:default/service-one',
    );
    expect(store.insertNewEntity).toHaveBeenCalledWith(
      'component:default/service-two',
    );
    expect(store.insertNewEntity).toHaveBeenCalledWith(
      'component:default/service-three',
    );
  });

  it('should synchronize entities with catalog - only additions needed', async () => {
    // Mock catalog having more entities than store
    const catalogEntities = [
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-one' },
        kind: 'Component',
      },
      {
        apiVersion: 'backstage.io/v1beta1',
        metadata: { name: 'service-two' },
        kind: 'Component',
      },
    ];

    catalogApi.getEntities.mockResolvedValue({ items: catalogEntities });
    store.getAllEntities.mockResolvedValue(['component:default/service-one']);

    await api.synchronizeEntitiesWithCatalog();

    // Should add 1 new entity
    expect(store.insertNewEntity).toHaveBeenCalledTimes(1);
    expect(store.insertNewEntity).toHaveBeenCalledWith(
      'component:default/service-two',
    );

    // Should not remove any entities
    expect(store.deleteEntity).not.toHaveBeenCalled();
  });

  it('should synchronize entities with catalog - only removals needed', async () => {
    // Mock store having more entities than catalog
    catalogApi.getEntities.mockResolvedValue({ items: [] });
    store.getAllEntities.mockResolvedValue([
      'component:default/service-one',
      'component:default/service-two',
    ]);

    await api.synchronizeEntitiesWithCatalog();

    // Should not add any entities
    expect(store.insertNewEntity).not.toHaveBeenCalled();

    // Should remove 2 entities
    expect(store.deleteEntity).toHaveBeenCalledTimes(2);
    expect(store.deleteEntity).toHaveBeenCalledWith(
      'component:default/service-one',
    );
    expect(store.deleteEntity).toHaveBeenCalledWith(
      'component:default/service-two',
    );
  });

  it('should get default entity overview', async () => {
    store.getProcessedEntities.mockResolvedValue([
      {
        entityRef: 'component:default/service-one',
        processedDate: DateTime.now().toJSDate(),
      },
      {
        entityRef: 'component:default/stale-service-two',
        processedDate: DateTime.now().minus({ days: 45 }).toJSDate(),
      },
    ]);

    store.getUnprocessedEntities.mockResolvedValue([
      'component:default/service-three',
      'component:default/service-four',
      'component:default/service-five',
    ]);

    const overview = await api.getEntitiesOverview();
    expect(overview.entityCount).toEqual(5);
    expect(overview.processedCount).toEqual(2);
    expect(overview.staleCount).toEqual(0);
    expect(overview.pendingCount).toEqual(3);
    expect(overview.filteredEntities).toEqual([
      'component:default/service-three',
      'component:default/service-four',
      'component:default/service-five',
    ]);
  });

  it('should get entity overview with stale items', async () => {
    const apiWithAge = new LinguistBackendClient(
      logger,
      store,
      urlReader,
      mockServices.auth(),
      catalogApi,
      { days: 5 },
    );
    store.getProcessedEntities.mockResolvedValue([
      {
        entityRef: 'component:default/service-one',
        processedDate: DateTime.now().toJSDate(),
      },
      {
        entityRef: 'component:default/stale-service-two',
        processedDate: DateTime.now().minus({ days: 45 }).toJSDate(),
      },
    ]);

    store.getUnprocessedEntities.mockResolvedValue([
      'component:default/service-three',
      'component:default/service-four',
      'component:default/service-five',
    ]);

    const overview = await apiWithAge.getEntitiesOverview();
    expect(overview.entityCount).toEqual(5);
    expect(overview.processedCount).toEqual(2);
    expect(overview.staleCount).toEqual(1);
    expect(overview.pendingCount).toEqual(4);
    expect(overview.filteredEntities).toEqual([
      'component:default/service-three',
      'component:default/service-four',
      'component:default/service-five',
      'component:default/stale-service-two',
    ]);
  });

  it('should generate and save languages for an entity', async () => {
    const spy = jest
      .spyOn(api, 'getLinguistResults')
      .mockImplementation(() => linguistResultMock);

    urlReader.readTree.mockResolvedValueOnce({
      files: async () => [
        {
          content: async () => Buffer.from('-- XXX: code-data', 'utf8'),
          path: 'my-file.js',
        },
      ],
      dir: async () => '/temp/my-code',
    } as UrlReaderServiceReadTreeResponse);

    const fsSpy = jest.spyOn(fs, 'remove');

    await api.generateEntityLanguages(
      'component:default/fake-service',
      'https://some.fake/service/',
    );
    // Analysis runs exactly once per attempt (Requirement 4.2)
    expect(api.getLinguistResults).toHaveBeenCalledTimes(1);
    expect(store.insertEntityResults).toHaveBeenCalled();
    // The resolved temp directory is cleaned up on success (Requirement 4.3)
    expect(fs.remove).toHaveBeenCalledWith('/temp/my-code');
    spy.mockClear();
    fsSpy.mockClear();
  });

  it('should clean up and mark an entity processed when it cannot be analysed', async () => {
    const entityRef = 'component:default/fake-service';
    const url = 'https://some.fake/service/';
    const fsSpy = jest.spyOn(fs, 'remove');

    // Linguist fails after the source tree was downloaded
    const spy = jest
      .spyOn(api, 'getLinguistResults')
      .mockRejectedValue(new Error('linguist failed'));
    urlReader.readTree.mockResolvedValue({
      dir: async () => '/temp/my-code',
    } as UrlReaderServiceReadTreeResponse);

    await expect(api.generateEntityLanguages(entityRef, url)).rejects.toThrow(
      'linguist failed',
    );
    // A failed analysis is not retried, so the source is downloaded only once
    expect(urlReader.readTree).toHaveBeenCalledTimes(1);
    expect(api.getLinguistResults).toHaveBeenCalledTimes(1);
    expect(setTimeout).not.toHaveBeenCalled();
    expect(fsSpy).toHaveBeenCalledTimes(1);
    expect(fsSpy).toHaveBeenCalledWith('/temp/my-code');
    expect(store.markEntityProcessed).toHaveBeenCalledWith(
      entityRef,
      expect.any(Date),
    );
    expect(store.insertEntityResults).not.toHaveBeenCalled();

    // Reading the source tree fails, so there is nothing to clean up
    fsSpy.mockClear();
    store.markEntityProcessed.mockClear();
    urlReader.readTree.mockRejectedValue(new Error('read failed'));

    await expect(api.generateEntityLanguages(entityRef, url)).rejects.toThrow(
      'read failed',
    );
    expect(fsSpy).not.toHaveBeenCalled();
    expect(store.markEntityProcessed).toHaveBeenCalledWith(
      entityRef,
      expect.any(Date),
    );

    spy.mockRestore();
    fsSpy.mockClear();
  });

  it('should retry transient failures before marking an entity processed', async () => {
    const entityRef = 'component:default/fake-service';
    const url = 'https://some.fake/service/';
    const spy = jest
      .spyOn(api, 'getLinguistResults')
      .mockImplementation(() => linguistResultMock);
    const readTreeResponse = {
      dir: async () => '/temp/my-code',
    } as UrlReaderServiceReadTreeResponse;

    // A single transient failure is retried and the entity is analysed
    urlReader.readTree
      .mockRejectedValueOnce(new Error('temporary failure'))
      .mockResolvedValueOnce(readTreeResponse);

    await api.generateEntityLanguages(entityRef, url);
    // The source fetch is retried once, but analysis runs only on the
    // successful attempt: the retry wraps readTree, so a transient readTree
    // failure never reaches getLinguistResults (Requirement 4.1)
    expect(urlReader.readTree).toHaveBeenCalledTimes(2);
    expect(api.getLinguistResults).toHaveBeenCalledTimes(1);
    expect(setTimeout).toHaveBeenCalledTimes(1);
    expect(store.insertEntityResults).toHaveBeenCalled();
    expect(store.markEntityProcessed).not.toHaveBeenCalled();

    // Persistent failures are given up on after the last attempt
    urlReader.readTree.mockReset();
    urlReader.readTree.mockRejectedValue(new Error('read failed'));

    await expect(api.generateEntityLanguages(entityRef, url)).rejects.toThrow(
      'read failed',
    );
    expect(urlReader.readTree).toHaveBeenCalledTimes(3);
    expect(store.markEntityProcessed).toHaveBeenCalledWith(
      entityRef,
      expect.any(Date),
    );

    spy.mockRestore();
  });

  it('should generate languages for entities using default', async () => {
    store.getProcessedEntities.mockResolvedValue([
      {
        entityRef: 'component:default/service-one',
        processedDate: DateTime.now().toJSDate(),
      },
      {
        entityRef: 'component:default/stale-service-two',
        processedDate: DateTime.now().minus({ days: 45 }).toJSDate(),
      },
    ]);

    store.getUnprocessedEntities.mockResolvedValue([
      'component:default/service-three',
      'component:default/service-four',
      'component:default/service-five',
    ]);

    const entity = {
      apiVersion: 'backstage.io/v1beta1',
      metadata: {
        name: 'service-one',
        annotations: {
          [LINGUIST_ANNOTATION]: 'https://some.fake/service/',
        },
      },
      kind: 'Component',
    };

    catalogApi.getEntityByRef.mockResolvedValue(entity);

    const resultsSpy = jest
      .spyOn(api, 'getLinguistResults')
      .mockImplementation(() => linguistResultMock);

    urlReader.readTree.mockResolvedValue({
      files: async () => [
        {
          content: async () => Buffer.from('-- XXX: code-data', 'utf8'),
          path: 'my-file.js',
        },
      ],
      dir: async () => '/temp/my-code',
    } as UrlReaderServiceReadTreeResponse);

    const fsSpy = jest.spyOn(fs, 'remove');

    const generateEntityLanguages = jest.spyOn(api, 'generateEntityLanguages');
    await api.generateEntitiesLanguages();
    expect(generateEntityLanguages).toHaveBeenCalledTimes(3);

    generateEntityLanguages.mockClear();
    resultsSpy.mockClear();
    fsSpy.mockClear();
  });

  it('should generate languages for entities using defined batch size', async () => {
    const apiWithBatchSize = new LinguistBackendClient(
      logger,
      store,
      urlReader,
      mockServices.auth(),
      catalogApi,
      undefined,
      2,
    );

    store.getProcessedEntities.mockResolvedValue([
      {
        entityRef: 'component:default/service-one',
        processedDate: DateTime.now().toJSDate(),
      },
      {
        entityRef: 'component:default/stale-service-two',
        processedDate: DateTime.now().minus({ days: 45 }).toJSDate(),
      },
    ]);

    store.getUnprocessedEntities.mockResolvedValue([
      'component:default/service-three',
      'component:default/service-four',
      'component:default/service-five',
    ]);

    const entity = {
      apiVersion: 'backstage.io/v1beta1',
      metadata: {
        name: 'service-one',
        annotations: {
          [LINGUIST_ANNOTATION]: 'https://some.fake/service/',
        },
      },
      kind: 'Component',
    };

    catalogApi.getEntityByRef.mockResolvedValue(entity);

    const resultsSpy = jest
      .spyOn(apiWithBatchSize, 'getLinguistResults')
      .mockImplementation(() => linguistResultMock);

    urlReader.readTree.mockResolvedValue({
      files: async () => [
        {
          content: async () => Buffer.from('-- XXX: code-data', 'utf8'),
          path: 'my-file.js',
        },
      ],
      dir: async () => '/temp/my-code',
    } as UrlReaderServiceReadTreeResponse);

    const fsSpy = jest.spyOn(fs, 'remove');

    const generateEntityLanguages = jest.spyOn(
      apiWithBatchSize,
      'generateEntityLanguages',
    );
    await apiWithBatchSize.generateEntitiesLanguages();
    expect(generateEntityLanguages).toHaveBeenCalledTimes(2);

    generateEntityLanguages.mockClear();
    resultsSpy.mockClear();
    fsSpy.mockClear();
  });

  it('should record processing metrics', async () => {
    const instruments = new Map<
      string,
      { add: jest.Mock; record: jest.Mock }
    >();
    const instrument = (name: string) => {
      const created = { add: jest.fn(), record: jest.fn() };
      instruments.set(name, created);
      return created;
    };
    const metrics = {
      createCounter: instrument,
      createGauge: instrument,
      createHistogram: instrument,
    } as unknown as MetricsService;

    const apiWithMetrics = new LinguistBackendClient(
      logger,
      store,
      urlReader,
      mockServices.auth(),
      catalogApi,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      metrics,
    );

    store.getProcessedEntities.mockResolvedValue([
      {
        entityRef: 'component:default/service-one',
        processedDate: DateTime.now().toJSDate(),
      },
    ]);
    store.getUnprocessedEntities.mockResolvedValue([
      'component:default/flaky-service',
      'component:default/broken-service',
    ]);
    catalogApi.getEntityByRef.mockResolvedValue({
      apiVersion: 'backstage.io/v1beta1',
      metadata: {
        name: 'service',
        annotations: { [LINGUIST_ANNOTATION]: 'https://some.fake/service/' },
      },
      kind: 'Component',
    });
    const resultsSpy = jest
      .spyOn(apiWithMetrics, 'getLinguistResults')
      .mockImplementation(() => linguistResultMock);
    const fsSpy = jest.spyOn(fs, 'remove').mockImplementation(async () => {});

    // The first entity succeeds after one retry, the second never succeeds
    urlReader.readTree
      .mockRejectedValueOnce(new Error('temporary failure'))
      .mockResolvedValueOnce({
        dir: async () => '/temp/my-code',
      } as UrlReaderServiceReadTreeResponse)
      .mockRejectedValue(new Error('read failed'));

    await apiWithMetrics.generateEntitiesLanguages();

    expect(
      instruments.get('linguist.entities.total')!.record,
    ).toHaveBeenCalledWith(3);
    expect(
      instruments.get('linguist.entities.pending')!.record,
    ).toHaveBeenCalledWith(2);

    const processed = instruments.get('linguist.entity.processed')!.add;
    expect(processed).toHaveBeenCalledTimes(2);
    expect(processed).toHaveBeenCalledWith(1, { result: 'success' });
    expect(processed).toHaveBeenCalledWith(1, { result: 'failure' });

    const duration = instruments.get(
      'linguist.entity.processing.duration',
    )!.record;
    expect(duration).toHaveBeenCalledTimes(2);
    expect(duration).toHaveBeenCalledWith(expect.any(Number), {
      result: 'success',
    });
    expect(duration).toHaveBeenCalledWith(expect.any(Number), {
      result: 'failure',
    });

    // One retry for the flaky entity, two for the broken one
    expect(
      instruments.get('linguist.source.fetch.retries')!.add,
    ).toHaveBeenCalledTimes(3);

    resultsSpy.mockRestore();
    fsSpy.mockRestore();
  });
});
