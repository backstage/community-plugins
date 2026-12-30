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

import {
  FactRetriever,
  FactRetrieverContext,
  FactRetrieverRegistration,
  FactRetrieverRegistry,
  FactSchemaDefinition,
  TechInsightFact,
  TechInsightsStore,
} from '@backstage-community/plugin-tech-insights-node';
import {
  DefaultFactRetrieverEngine,
  FactRetrieverEngine,
} from './FactRetrieverEngine';
import { DatabaseManager } from '@backstage/backend-defaults/database';
import { ConfigReader } from '@backstage/config';
import {
  TestDatabaseId,
  TestDatabases,
  mockServices,
} from '@backstage/backend-test-utils';
import { DefaultSchedulerService } from '@backstage/backend-defaults/scheduler';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';

jest.setTimeout(60_000);

const testFactRetriever: FactRetriever = {
  id: 'test_factretriever',
  version: '0.0.1',
  title: 'Test 1',
  description: 'testing',
  entityFilter: [{ kind: 'component' }],
  schema: {
    testnumberfact: {
      type: 'integer',
      description: '',
    },
  },
  handler: jest.fn(async () => {
    return [
      {
        entity: {
          namespace: 'a',
          kind: 'a',
          name: 'a',
        },
        facts: {
          testnumberfact: 1,
        },
      },
    ];
  }),
};

const defaultCadence = '1 * * * *';

describe('FactRetrieverEngine', () => {
  let engine: FactRetrieverEngine;
  type FactSchemaAssertionCallback = (
    factSchemaDefinition: FactSchemaDefinition,
  ) => void;

  type FactInsertionAssertionCallback = ({
    facts,
    id,
  }: {
    id: string;
    facts: TechInsightFact[];
  }) => void;

  function createMockRepository(
    insertCallback: FactInsertionAssertionCallback,
    assertionCallback: FactSchemaAssertionCallback,
  ): TechInsightsStore {
    return {
      async insertFacts(f: { facts: TechInsightFact[]; id: string }) {
        insertCallback(f);
      },
      async insertFactSchema(def: FactSchemaDefinition) {
        assertionCallback(def);
      },
    } as unknown as TechInsightsStore;
  }

  function createMockFactRetrieverRegistry(
    cadence?: string,
    factRetriever?: FactRetriever,
  ): FactRetrieverRegistry {
    const cron = cadence ?? defaultCadence;
    const retriever: FactRetriever = factRetriever
      ? factRetriever
      : testFactRetriever;
    return {
      listRetrievers(): FactRetriever[] {
        return [retriever];
      },
      listRegistrations(): FactRetrieverRegistration[] {
        return [{ factRetriever: retriever, cadence: cron }];
      },
      get: (_: string): FactRetrieverRegistration => {
        return { factRetriever: retriever, cadence: cron };
      },
    } as unknown as FactRetrieverRegistry;
  }

  const databases = TestDatabases.create({
    ids: ['POSTGRES_16', 'POSTGRES_12', 'SQLITE_3'],
  });

  async function createEngine(
    databaseId: TestDatabaseId,
    insert: FactInsertionAssertionCallback,
    schema: FactSchemaAssertionCallback,
    cadence?: string,
    factRetriever?: FactRetriever,
  ): Promise<FactRetrieverEngine> {
    const knex = await databases.init(databaseId);
    const databaseManager: Partial<DatabaseManager> = {
      forPlugin: (_: string) => ({
        getClient: async () => knex,
      }),
    };
    const manager = databaseManager as DatabaseManager;
    const logger = mockServices.logger.mock();
    const urlReader = mockServices.urlReader.mock();
    const lifecycle = mockServices.lifecycle.mock();
    const rootLifecycle = mockServices.rootLifecycle.mock();
    const httpRouter = mockServices.httpRouter.mock();
    const database = manager.forPlugin('tech-insights', { logger, lifecycle });
    const scheduler = DefaultSchedulerService.create({
      database,
      logger,
      metrics: metricsServiceMock.mock(),
      rootLifecycle,
      httpRouter,
      pluginMetadata: { getId: () => 'plugin-id' },
    });
    return await DefaultFactRetrieverEngine.create({
      factRetrieverContext: {
        logger,
        config: ConfigReader.fromConfigs([]),
        auth: mockServices.auth(),
        urlReader,
        discovery: {
          getBaseUrl: (_: string) => Promise.resolve('http://mock.url'),
          getExternalBaseUrl: (_: string) => Promise.resolve('http://mock.url'),
        },
      },
      factRetrieverRegistry: createMockFactRetrieverRegistry(
        cadence,
        factRetriever,
      ),
      repository: createMockRepository(insert, schema),
      scheduler,
    });
  }

  it.each(databases.eachSupportedId())(
    'Should update fact retriever schemas on initialization with %s',
    async databaseId => {
      const schemaAssertionCallback = jest.fn((def: FactSchemaDefinition) => {
        expect(def.id).toEqual('test_factretriever');
        expect(def.version).toEqual('0.0.1');
        expect(def.entityFilter).toEqual([{ kind: 'component' }]);
        expect(def.schema).toEqual({
          testnumberfact: {
            type: 'integer',
            description: '',
          },
        });
      });

      engine = await createEngine(
        databaseId,
        () => {},
        schemaAssertionCallback,
      );
      expect(schemaAssertionCallback).toHaveBeenCalled();
    },
  );

  it.each(databases.eachSupportedId())(
    'Should insert facts when scheduled step is run with %s',
    async databaseId => {
      function insertCallback({
        facts,
        id,
      }: {
        id: string;
        facts: TechInsightFact[];
      }) {
        expect(facts).toHaveLength(1);
        expect(id).toEqual('test_factretriever');
        expect(facts[0]).toEqual({
          entity: {
            namespace: 'a',
            kind: 'a',
            name: 'a',
          },
          facts: {
            testnumberfact: 1,
          },
        });
      }

      jest.useFakeTimers();

      try {
        const handler = jest.fn();
        engine = await createEngine(
          databaseId,
          insertCallback,
          () => {},
          undefined,
          { ...testFactRetriever, handler },
        );
        await engine.schedule();
        const job = await engine.getJobRegistration(testFactRetriever.id);
        expect(job.cadence!!).toEqual(defaultCadence);

        await engine.triggerJob(job.factRetriever.id);
        jest.advanceTimersByTime(5000);

        const handlerParam = await new Promise(resolve =>
          handler.mockImplementation(resolve),
        );

        await expect(handlerParam).toEqual(
          expect.objectContaining({
            entityFilter: testFactRetriever.entityFilter,
            signal: expect.any(AbortSignal),
          }),
        );
      } finally {
        jest.useRealTimers();
      }
    },
  );

  it('Should let the fact retriever handler observe the scheduler abort signal', async () => {
    const handler = jest.fn(
      (ctx: FactRetrieverContext) =>
        new Promise<TechInsightFact[]>(resolve => {
          ctx.signal?.addEventListener('abort', () => resolve([]));
        }),
    );
    const scheduler = mockServices.scheduler.mock();
    engine = await DefaultFactRetrieverEngine.create({
      factRetrieverContext: {
        logger: mockServices.logger.mock(),
        config: ConfigReader.fromConfigs([]),
        auth: mockServices.auth(),
        urlReader: mockServices.urlReader.mock(),
        discovery: {
          getBaseUrl: (_: string) => Promise.resolve('http://mock.url'),
          getExternalBaseUrl: (_: string) => Promise.resolve('http://mock.url'),
        },
      },
      factRetrieverRegistry: createMockFactRetrieverRegistry(undefined, {
        ...testFactRetriever,
        handler,
      }),
      repository: createMockRepository(
        () => {},
        () => {},
      ),
      scheduler,
    });
    await engine.schedule();

    const { fn } = scheduler.scheduleTask.mock.calls[0][0];
    const controller = new AbortController();
    const run = fn(controller.signal);

    const ctx = handler.mock.calls[0][0];
    expect(ctx.signal).toBe(controller.signal);
    expect(ctx.signal?.aborted).toBe(false);

    controller.abort();
    await run;

    expect(ctx.signal?.aborted).toBe(true);
  });
});

describe('FactRetrieverEngine.refreshEntityFacts', () => {
  const entityRef = { kind: 'Component', namespace: 'default', name: 'svc' };
  const otherRef = { kind: 'Component', namespace: 'default', name: 'other' };
  const entityFact = (id: string, entity = entityRef) => ({
    entity,
    facts: { [id]: 1 },
  });

  function retriever(
    id: string,
    handler: FactRetriever['handler'],
    entityFilter?: FactRetriever['entityFilter'],
  ): FactRetriever {
    return { id, version: '0.0.1', schema: {}, entityFilter, handler };
  }

  async function createEngine(registrations: FactRetrieverRegistration[]) {
    const insertFacts = jest.fn();
    const engine = await DefaultFactRetrieverEngine.create({
      factRetrieverContext: {
        logger: mockServices.logger.mock(),
        config: ConfigReader.fromConfigs([]),
        auth: mockServices.auth(),
        urlReader: mockServices.urlReader.mock(),
        discovery: mockServices.discovery(),
      },
      factRetrieverRegistry: {
        listRetrievers: async () => registrations.map(it => it.factRetriever),
        listRegistrations: async () => registrations,
      } as unknown as FactRetrieverRegistry,
      repository: {
        insertFacts,
        insertFactSchema: jest.fn(),
      } as unknown as TechInsightsStore,
      scheduler: mockServices.scheduler.mock(),
    });
    return { engine, insertFacts };
  }

  it('runs each applicable fact retriever once for all entities', async () => {
    const forComponents = jest.fn(async () => [
      entityFact('components'),
      entityFact('components', otherRef),
    ]);
    const forSystems = jest.fn(async () => []);
    const failing = jest.fn(async () => {
      throw new Error('source unreachable');
    });
    const { engine, insertFacts } = await createEngine([
      {
        factRetriever: retriever('components', forComponents, {
          kind: 'component',
        }),
        cadence: '* * * * *',
        lifecycle: { maxItems: 2 },
      },
      {
        factRetriever: retriever('systems', forSystems, { kind: 'system' }),
        cadence: '* * * * *',
      },
      {
        factRetriever: retriever('failing', failing),
        cadence: '* * * * *',
      },
    ]);

    const result = await engine.refreshEntityFacts({
      entityRefs: [entityRef, otherRef],
    });

    const scopedFilter = [
      {
        kind: 'Component',
        'metadata.namespace': 'default',
        'metadata.name': ['svc', 'other'],
      },
    ];
    expect(forComponents).toHaveBeenCalledTimes(1);
    expect(forComponents).toHaveBeenCalledWith(
      expect.objectContaining({ entityFilter: scopedFilter }),
    );
    expect(forSystems).not.toHaveBeenCalled();
    expect(insertFacts).toHaveBeenCalledWith({
      id: 'components',
      facts: [entityFact('components'), entityFact('components', otherRef)],
      lifecycle: { maxItems: 2 },
    });
    expect(result).toEqual({
      results: [
        { factRetrieverId: 'components', facts: 2 },
        {
          factRetrieverId: 'failing',
          facts: 0,
          error: expect.objectContaining({ message: 'source unreachable' }),
        },
      ],
    });
  });

  it('runs only the requested fact retrievers', async () => {
    const first = jest.fn(async () => [entityFact('first')]);
    const second = jest.fn(async () => [entityFact('second')]);
    const { engine } = await createEngine([
      { factRetriever: retriever('first', first), cadence: '* * * * *' },
      { factRetriever: retriever('second', second), cadence: '* * * * *' },
    ]);

    await expect(
      engine.refreshEntityFacts({
        entityRefs: [entityRef],
        factRetrieverIds: ['second'],
      }),
    ).resolves.toEqual({
      results: [{ factRetrieverId: 'second', facts: 1 }],
    });
    expect(first).not.toHaveBeenCalled();

    await expect(
      engine.refreshEntityFacts({
        entityRefs: [entityRef],
        factRetrieverIds: ['unknown'],
      }),
    ).rejects.toThrow('Unknown fact retrievers: unknown');
  });
});
