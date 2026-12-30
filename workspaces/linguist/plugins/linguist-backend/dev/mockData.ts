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

/*
 * Mock data for the dev backend: a catalog of fake entities plus Linguist
 * results in every state, so the admin page can be exercised end to end.
 *
 * Dev only, it is not part of the published plugin. Set
 * LINGUIST_MOCK_DATA=false to start without it.
 */

import { randomUUID } from 'node:crypto';
import { JsonObject } from '@backstage/types';
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import {
  catalogProcessingExtensionPoint,
  catalogServiceRef,
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';

const MOCK_ANNOTATION = 'linguist.dev/mock';
const LOCATION = 'url:https://linguist-mock.invalid/catalog';
const DAY = 86_400_000;

/** Small deterministic PRNG so the data is the same on every start. */
const createRandom = (seed: number) => {
  let state = seed;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

type LanguageDef = { name: string; type: string; color: string };

const LANG: Record<string, LanguageDef> = {
  TypeScript: { name: 'TypeScript', type: 'programming', color: '#3178c6' },
  TSX: { name: 'TSX', type: 'programming', color: '#3178c6' },
  JavaScript: { name: 'JavaScript', type: 'programming', color: '#f1e05a' },
  Java: { name: 'Java', type: 'programming', color: '#b07219' },
  Kotlin: { name: 'Kotlin', type: 'programming', color: '#A97BFF' },
  Go: { name: 'Go', type: 'programming', color: '#00ADD8' },
  Python: { name: 'Python', type: 'programming', color: '#3572A5' },
  Rust: { name: 'Rust', type: 'programming', color: '#dea584' },
  'C#': { name: 'C#', type: 'programming', color: '#178600' },
  Shell: { name: 'Shell', type: 'programming', color: '#89e051' },
  Dockerfile: { name: 'Dockerfile', type: 'programming', color: '#384d54' },
  HCL: { name: 'HCL', type: 'programming', color: '#844FBA' },
  CSS: { name: 'CSS', type: 'markup', color: '#563d7c' },
  HTML: { name: 'HTML', type: 'markup', color: '#e34c26' },
  YAML: { name: 'YAML', type: 'data', color: '#cb171e' },
  JSON: { name: 'JSON', type: 'data', color: '#292929' },
  Markdown: { name: 'Markdown', type: 'prose', color: '#083fa1' },
};

/** Language mixes with rough weights, picked per entity. */
const PROFILES: Array<Array<[string, number]>> = [
  [
    ['TypeScript', 70],
    ['JavaScript', 10],
    ['JSON', 8],
    ['YAML', 6],
    ['Markdown', 4],
    ['Dockerfile', 2],
  ],
  [
    ['TSX', 55],
    ['TypeScript', 25],
    ['CSS', 12],
    ['HTML', 4],
    ['JSON', 4],
  ],
  [
    ['Java', 78],
    ['Kotlin', 8],
    ['YAML', 8],
    ['Shell', 4],
    ['Dockerfile', 2],
  ],
  [
    ['Kotlin', 72],
    ['Java', 15],
    ['YAML', 9],
    ['Markdown', 4],
  ],
  [
    ['Go', 85],
    ['YAML', 8],
    ['Shell', 4],
    ['Dockerfile', 3],
  ],
  [
    ['Python', 80],
    ['Shell', 8],
    ['YAML', 7],
    ['Markdown', 5],
  ],
  [
    ['Rust', 88],
    ['Shell', 4],
    ['Markdown', 5],
    ['YAML', 3],
  ],
  [
    ['C#', 82],
    ['JSON', 9],
    ['YAML', 6],
    ['Markdown', 3],
  ],
  [
    ['HCL', 60],
    ['Shell', 20],
    ['YAML', 15],
    ['Markdown', 5],
  ],
];

const API_PROFILE: Array<[string, number]> = [
  ['YAML', 70],
  ['JSON', 20],
  ['Markdown', 10],
];

const DOMAINS = [
  'payments',
  'checkout',
  'catalog',
  'search',
  'identity',
  'billing',
  'shipping',
  'inventory',
  'pricing',
  'notifications',
  'analytics',
  'media',
  'playlist',
  'recommendations',
  'ads',
  'reporting',
  'onboarding',
  'support',
];
const SERVICE_SUFFIXES = [
  'service',
  'worker',
  'gateway',
  'web',
  'ingest',
  'scheduler',
  'cache',
  'indexer',
  'proxy',
  'jobs',
];
/** Kind of state an entity is seeded in. */
type Seed =
  | 'processed'
  | 'stale'
  | 'pending-new'
  | 'pending-refresh'
  | 'failed';

type MockEntity = { entity: Entity; ref: string; seed: Seed };

const SEED_PLAN: Array<[Seed, number]> = [
  ['processed', 0.56],
  ['stale', 0.2],
  ['pending-new', 0.12],
  ['pending-refresh', 0.07],
  ['failed', 0.05],
];

const pickSeed = (random: () => number): Seed => {
  let roll = random();
  for (const [seed, share] of SEED_PLAN) {
    roll -= share;
    if (roll < 0) return seed;
  }
  return 'processed';
};

const makeEntity = (
  kind: 'Component' | 'API',
  name: string,
  namespace: string,
  description: string,
): Entity => {
  const annotations = {
    [MOCK_ANNOTATION]: 'true',
    'backstage.io/managed-by-location': LOCATION,
    'backstage.io/managed-by-origin-location': LOCATION,
    // An invalid host fails fast in the URL reader, so the scheduled task
    // never downloads anything for mock entities.
    'backstage.io/linguist': `https://linguist-mock.invalid/${namespace}/${name}`,
  };
  const specs: Record<typeof kind, JsonObject> = {
    API: {
      owner: 'group:default/guests',
      type: 'openapi',
      lifecycle: 'production',
      definition:
        'openapi: 3.0.0\ninfo:\n  title: Mock\n  version: 1.0.0\npaths: {}\n',
    },
    Component: {
      owner: 'group:default/guests',
      type: name.endsWith('-web') ? 'website' : 'service',
      lifecycle: 'production',
    },
  };
  const spec = specs[kind];
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind,
    metadata: { name, namespace, description, annotations },
    spec,
  };
};

/** Builds the mock catalog: about 145 components and APIs. */
export const buildMockEntities = (): MockEntity[] => {
  const random = createRandom(42);
  const result: MockEntity[] = [];
  const add = (entity: Entity, seed?: Seed) =>
    result.push({
      entity,
      ref: stringifyEntityRef(entity),
      seed: seed ?? pickSeed(random),
    });

  for (const domain of DOMAINS) {
    for (const suffix of SERVICE_SUFFIXES) {
      if (random() < 0.4) continue;
      const namespace = random() < 0.2 ? 'platform' : 'default';
      add(
        makeEntity(
          'Component',
          `${domain}-${suffix}`,
          namespace,
          `Mock ${suffix} for the ${domain} domain`,
        ),
      );
    }
    add(makeEntity('API', `${domain}-api`, 'default', `${domain} REST API`));
    if (random() < 0.6) {
      add(
        makeEntity(
          'API',
          `${domain}-events`,
          'default',
          `${domain} event stream`,
        ),
      );
    }
  }

  // Edge cases for search: LIKE wildcards must match literally.
  add(
    makeEntity('Component', 'legacy_billing_batch', 'default', 'Underscores'),
    'processed',
  );
  add(
    makeEntity('Component', 'legacyXbillingXbatch', 'default', 'Decoy for _'),
    'processed',
  );
  // A very long name to check truncation in the table.
  add(
    makeEntity(
      'Component',
      'enterprise-customer-data-platform-synchronisation-orchestrator',
      'default',
      'Long name',
    ),
    'stale',
  );
  return result;
};

const breakdownFor = (entity: Entity, random: () => number) => {
  let profile = PROFILES[Math.floor(random() * PROFILES.length)];
  if (entity.kind === 'API') profile = API_PROFILE;
  const totalBytes = Math.floor(20_000 + random() * 4_000_000);
  const weights = profile.map(
    ([lang, w]) => [lang, w * (0.6 + random() * 0.8)] as const,
  );
  const weightSum = weights.reduce((sum, [, w]) => sum + w, 0);
  const breakdown = weights.map(([lang, w]) => {
    const bytes = Math.round((w / weightSum) * totalBytes);
    return {
      ...LANG[lang],
      bytes,
      percentage: +((bytes / totalBytes) * 100).toFixed(2),
    };
  });
  return { breakdown, totalBytes };
};

const rowFor = ({ entity, seed }: MockEntity, random: () => number) => {
  const now = Date.now();
  // Processed within the last 29 days, so inside the 30 day refresh age.
  const fresh = new Date(now - Math.floor(random() * 29 * DAY + 60_000));
  // Between 31 and 400 days old, so stale.
  const old = new Date(now - Math.floor((31 + random() * 369) * DAY));
  const languages = (processedDate: Date) => {
    const { breakdown, totalBytes } = breakdownFor(entity, random);
    return JSON.stringify({
      languageCount: breakdown.length,
      totalBytes,
      processedDate: processedDate.toISOString(),
      breakdown,
    });
  };

  switch (seed) {
    case 'processed':
      return { languages: languages(fresh), processed_date: fresh };
    case 'stale':
      return { languages: languages(old), processed_date: old };
    case 'pending-refresh':
      // Refreshed from the admin page: keeps its old breakdown.
      return { languages: languages(fresh), processed_date: null };
    case 'failed':
      // Processing failed: marked processed but has no language data.
      return { languages: null, processed_date: fresh };
    case 'pending-new':
    default:
      return { languages: null, processed_date: null };
  }
};

class MockEntityProvider implements EntityProvider {
  constructor(private readonly entities: MockEntity[]) {}

  getProviderName() {
    return 'linguist-mock-entities';
  }

  async connect(connection: EntityProviderConnection) {
    await connection.applyMutation({
      type: 'full',
      entities: this.entities.map(({ entity }) => ({
        entity,
        locationKey: 'linguist-mock',
      })),
    });
  }
}

const enabled = () => process.env.LINGUIST_MOCK_DATA !== 'false';

/** Adds the mock entities to the catalog. */
export const catalogModuleLinguistMockEntities = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'linguist-mock-entities',
  register(env) {
    env.registerInit({
      deps: { catalog: catalogProcessingExtensionPoint },
      async init({ catalog }) {
        if (!enabled()) return;
        catalog.addEntityProvider(new MockEntityProvider(buildMockEntities()));
      },
    });
  },
});

/**
 * Writes Linguist results for the mock entities once the catalog has them.
 * Rows are upserted, so this also wins if the Linguist task has already
 * picked the entities up as new.
 */
export const linguistModuleMockResults = createBackendModule({
  pluginId: 'linguist',
  moduleId: 'mock-results',
  register(env) {
    env.registerInit({
      deps: {
        database: coreServices.database,
        lifecycle: coreServices.rootLifecycle,
        logger: coreServices.logger,
        auth: coreServices.auth,
        catalog: catalogServiceRef,
      },
      async init({ database, lifecycle, logger, auth, catalog }) {
        if (!enabled()) return;
        const mocks = buildMockEntities();

        // Waits until the catalog has finished ingesting the mock entities,
        // that is the count is non-zero and has stopped growing.
        const waitForCatalog = async (): Promise<Set<string>> => {
          let previous = -1;
          for (let attempt = 0; attempt < 90; attempt++) {
            const { items } = await catalog.getEntities(
              {
                filter: {
                  [`metadata.annotations.${MOCK_ANNOTATION}`]:
                    CATALOG_FILTER_EXISTS,
                },
                fields: ['kind', 'metadata.name', 'metadata.namespace'],
              },
              { credentials: await auth.getOwnServiceCredentials() },
            );
            if (items.length > 0 && items.length === previous) {
              return new Set(items.map(e => stringifyEntityRef(e)));
            }
            previous = items.length;
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
          return new Set();
        };

        const seed = async () => {
          const inCatalog = await waitForCatalog();
          if (inCatalog.size === 0) {
            logger.warn('Mock entities never reached the catalog, skipping');
            return;
          }
          const missing = mocks.length - inCatalog.size;
          if (missing > 0) {
            logger.warn(
              `${missing} mock entities were rejected by the catalog, check catalog.rules`,
            );
          }
          const knex = await database.getClient();
          const random = createRandom(7);
          const seeded = mocks.filter(m => inCatalog.has(m.ref));
          const rows = seeded.map(mock => ({
            id: randomUUID(),
            entity_ref: mock.ref,
            ...rowFor(mock, random),
          }));
          for (let i = 0; i < rows.length; i += 50) {
            await knex('entity_result')
              .insert(rows.slice(i, i + 50))
              .onConflict('entity_ref')
              .merge(['languages', 'processed_date']);
          }
          const tally = seeded.reduce<Record<string, number>>((acc, m) => {
            acc[m.seed] = (acc[m.seed] ?? 0) + 1;
            return acc;
          }, {});
          logger.info(
            `Seeded ${rows.length} mock Linguist results: ${JSON.stringify(
              tally,
            )}`,
          );
        };

        lifecycle.addStartupHook(() => {
          seed().catch(error =>
            logger.error(`Seeding mock Linguist results failed: ${error}`),
          );
        });
      },
    });
  },
});
