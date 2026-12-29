/*
 * Copyright 2022 The Backstage Authors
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
  EntitiesOverview,
  EntityResults,
  Language,
  Languages,
  LINGUIST_ANNOTATION,
} from '@backstage-community/plugin-linguist-common';
import {
  CATALOG_FILTER_EXISTS,
  CatalogApi,
  GetEntitiesRequest,
} from '@backstage/catalog-client';
import { UrlReaderService } from '@backstage/backend-plugin-api';

import { DateTime } from 'luxon';
import { performance } from 'node:perf_hooks';
import { LinguistBackendStore } from '../db';
import fs from 'fs-extra';
import linguist from 'linguist-js';
import {
  ANNOTATION_SOURCE_LOCATION,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { assertError } from '@backstage/errors';
import { HumanDuration } from '@backstage/types';
import { Results } from 'linguist-js/dist/types';
import { type AuthService, LoggerService } from '@backstage/backend-plugin-api';
import type {
  MetricsService,
  MetricsServiceCounter,
  MetricsServiceGauge,
  MetricsServiceHistogram,
} from '@backstage/backend-plugin-api/alpha';

const MAX_ATTEMPTS = 3;
const RETRY_BASE_DELAY_MS = 1000;

async function delay(ms: number): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Runs the operation, retrying transient failures with exponential backoff.
 */
async function withRetry<T>(
  entityRef: string,
  logger: LoggerService | undefined,
  operation: () => Promise<T>,
  onRetry?: () => void,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= MAX_ATTEMPTS) {
        throw error;
      }
      const delayMs = RETRY_BASE_DELAY_MS * 2 ** (attempt - 1);
      logger?.warn(
        `Attempt ${attempt} of ${MAX_ATTEMPTS} to process "${entityRef}" failed, retrying in ${delayMs}ms: ${error}`,
      );
      onRetry?.();
      await delay(delayMs);
    }
  }
}

/** @public */
export interface LinguistBackendApi {
  getEntityLanguages(entityRef: string): Promise<Languages>;
  processEntities(): Promise<void>;
}

type ProcessingResult = { result: 'success' | 'failure' };

type LinguistMetrics = {
  entitiesTotal: MetricsServiceGauge;
  entitiesPending: MetricsServiceGauge;
  entitiesProcessed: MetricsServiceCounter<ProcessingResult>;
  entityProcessingDuration: MetricsServiceHistogram<ProcessingResult>;
  sourceFetchRetries: MetricsServiceCounter;
};

function createLinguistMetrics(metrics: MetricsService): LinguistMetrics {
  return {
    entitiesTotal: metrics.createGauge('linguist.entities.total', {
      description: 'Number of entities tracked by Linguist',
      unit: '{entity}',
    }),
    entitiesPending: metrics.createGauge('linguist.entities.pending', {
      description:
        'Number of entities waiting to be processed, including stale entities',
      unit: '{entity}',
    }),
    entitiesProcessed: metrics.createCounter<ProcessingResult>(
      'linguist.entity.processed',
      {
        description: 'Number of entities processed by Linguist',
        unit: '{entity}',
      },
    ),
    entityProcessingDuration: metrics.createHistogram<ProcessingResult>(
      'linguist.entity.processing.duration',
      {
        description:
          'Time taken to fetch and analyze the source of a single entity',
        unit: 's',
      },
    ),
    sourceFetchRetries: metrics.createCounter('linguist.source.fetch.retries', {
      description: 'Number of retried attempts to fetch entity source',
      unit: '{retry}',
    }),
  };
}

/** @public */
export class LinguistBackendClient implements LinguistBackendApi {
  private readonly logger: LoggerService;
  private readonly store: LinguistBackendStore;
  private readonly urlReader: UrlReaderService;
  private readonly auth: AuthService;

  private readonly catalogApi: CatalogApi;
  private readonly age?: HumanDuration;
  private readonly batchSize?: number;
  private readonly useSourceLocation?: boolean;
  private readonly kind: string[];
  private readonly linguistJsOptions?: Record<string, unknown>;
  private readonly metrics?: LinguistMetrics;
  public constructor(
    logger: LoggerService,
    store: LinguistBackendStore,
    urlReader: UrlReaderService,
    auth: AuthService,
    catalogApi: CatalogApi,
    age?: HumanDuration,
    batchSize?: number,
    useSourceLocation?: boolean,
    kind?: string[],
    linguistJsOptions?: Record<string, unknown>,
    metrics?: MetricsService,
  ) {
    this.logger = logger;
    this.store = store;
    this.urlReader = urlReader;
    this.auth = auth;
    this.catalogApi = catalogApi;
    this.batchSize = batchSize;
    this.age = age;
    this.useSourceLocation = useSourceLocation;
    this.kind = kindOrDefault(kind);
    this.linguistJsOptions = linguistJsOptions;
    this.metrics = metrics ? createLinguistMetrics(metrics) : undefined;
  }

  async getEntityLanguages(entityRef: string): Promise<Languages> {
    this.logger?.debug(`Getting languages for entity "${entityRef}"`);

    return this.store.getEntityResults(entityRef);
  }

  async processEntities(): Promise<void> {
    this.logger?.info('Synchronizing list of entities');
    await this.synchronizeEntitiesWithCatalog();

    this.logger?.info('Processing applicable entities through Linguist');
    await this.generateEntitiesLanguages();
  }

  /** @internal */
  async synchronizeEntitiesWithCatalog(): Promise<void> {
    this.logger?.info(
      'Synchronizing entities between Catalog and Linguist store',
    );

    const annotationKey = this.useSourceLocation
      ? ANNOTATION_SOURCE_LOCATION
      : LINGUIST_ANNOTATION;
    const request: GetEntitiesRequest = {
      filter: {
        kind: this.kind,
        [`metadata.annotations.${annotationKey}`]: CATALOG_FILTER_EXISTS,
      },
      fields: ['kind', 'metadata'],
    };

    const { token } = await this.auth.getPluginRequestToken({
      onBehalfOf: await this.auth.getOwnServiceCredentials(),
      targetPluginId: 'catalog',
    });
    const response = await this.catalogApi.getEntities(request, { token });
    const catalogEntities = response.items;

    const catalogEntityRefs = new Set(
      catalogEntities.map(entity => stringifyEntityRef(entity)),
    );

    const storedEntityRefs = new Set(await this.store.getAllEntities());

    const entitiesToAdd = [...catalogEntityRefs].filter(
      entityRef => !storedEntityRefs.has(entityRef),
    );

    const entitiesToRemove = [...storedEntityRefs].filter(
      entityRef => !catalogEntityRefs.has(entityRef),
    );

    if (entitiesToAdd.length > 0) {
      this.logger?.info(`Adding ${entitiesToAdd.length} new entities`);
      for (const entityRef of entitiesToAdd) {
        await this.store.insertNewEntity(entityRef);
      }
    }

    if (entitiesToRemove.length > 0) {
      this.logger?.info(`Removing ${entitiesToRemove.length} stale entities`);
      for (const entityRef of entitiesToRemove) {
        this.logger?.info(
          `Entity ${entityRef} was not found in the Catalog, it will be deleted`,
        );
        await this.store.deleteEntity(entityRef);
      }
    }

    this.logger?.info(
      `Synchronization complete: ${entitiesToAdd.length} added, ${entitiesToRemove.length} removed, ${catalogEntityRefs.size} total in catalog`,
    );
  }

  /** @internal */
  async generateEntitiesLanguages(): Promise<void> {
    const entitiesOverview = await this.getEntitiesOverview();
    this.logger?.info(
      `Entities overview: Entity: ${entitiesOverview.entityCount}, Processed: ${entitiesOverview.processedCount}, Pending: ${entitiesOverview.pendingCount}, Stale ${entitiesOverview.staleCount}`,
    );
    this.metrics?.entitiesTotal.record(entitiesOverview.entityCount);
    this.metrics?.entitiesPending.record(entitiesOverview.pendingCount);

    const entities = entitiesOverview.filteredEntities.slice(
      0,
      this.batchSize ?? 20,
    );

    for (const entityRef of entities) {
      const { token } = await this.auth.getPluginRequestToken({
        onBehalfOf: await this.auth.getOwnServiceCredentials(),
        targetPluginId: 'catalog',
      });
      const entity = await this.catalogApi.getEntityByRef(entityRef, {
        token,
      });
      const annotationKey = this.useSourceLocation
        ? ANNOTATION_SOURCE_LOCATION
        : LINGUIST_ANNOTATION;

      let url = entity?.metadata.annotations?.[annotationKey] ?? '';
      if (url.startsWith('url:')) {
        url = url.slice(4);
      }

      const startTime = performance.now();
      try {
        await this.generateEntityLanguages(entityRef, url);
        this.recordEntityProcessed('success', startTime);
      } catch (error) {
        this.recordEntityProcessed('failure', startTime);
        assertError(error);
        this.logger.error(
          `Unable to process "${entityRef}" using "${url}", message: ${error.message}, stack: ${error.stack}`,
        );
      }
    }
  }

  private recordEntityProcessed(
    result: ProcessingResult['result'],
    startTime: number,
  ): void {
    this.metrics?.entitiesProcessed.add(1, { result });
    this.metrics?.entityProcessingDuration.record(
      (performance.now() - startTime) / 1000,
      { result },
    );
  }

  /** @internal */
  async getEntitiesOverview(): Promise<EntitiesOverview> {
    this.logger?.debug('Getting pending entities');

    const processedEntities = await this.store.getProcessedEntities();
    const staleEntities = processedEntities
      .filter(pe => {
        if (this.age === undefined) return false;
        const staleDate = DateTime.now().minus(this.age as HumanDuration);
        return DateTime.fromJSDate(pe.processedDate) <= staleDate;
      })
      .map(pe => pe.entityRef);

    const unprocessedEntities = await this.store.getUnprocessedEntities();
    const filteredEntities = unprocessedEntities.concat(staleEntities);

    const entitiesOverview: EntitiesOverview = {
      entityCount: unprocessedEntities.length + processedEntities.length,
      processedCount: processedEntities.length,
      staleCount: staleEntities.length,
      pendingCount: filteredEntities.length,
      filteredEntities: filteredEntities,
    };

    return entitiesOverview;
  }

  /** @internal */
  async generateEntityLanguages(
    entityRef: string,
    url: string,
  ): Promise<string> {
    this.logger?.info(
      `Processing languages for entity ${entityRef} from ${url}`,
    );

    let results: Results;
    try {
      // Only fetching the source is retried. The analysis runs on files that
      // are already on disk, so a failure there is unlikely to be transient
      // and retrying it would download the whole source tree again.
      const dir = await withRetry(
        entityRef,
        this.logger,
        async () => {
          const readTreeResponse = await this.urlReader.readTree(url);
          return readTreeResponse.dir();
        },
        () => this.metrics?.sourceFetchRetries.add(1),
      );
      try {
        results = await this.getLinguistResults(dir);
      } finally {
        this.logger?.info(`Cleaning up files from ${dir}`);
        await fs.remove(dir);
      }
    } catch (error) {
      // Mark the entity processed so it does not block the pending queue
      await this.store.markEntityProcessed(entityRef, new Date());
      throw error;
    }

    const totalBytes = results.languages.bytes;
    const langResults = results.languages.results;

    const breakdown: Language[] = [];
    for (const key in langResults) {
      if (Object.prototype.hasOwnProperty.call(langResults, key)) {
        const lang: Language = {
          name: key,
          percentage: +((langResults[key].bytes / totalBytes) * 100).toFixed(2),
          bytes: langResults[key].bytes,
          type: langResults[key].type,
          color: langResults[key].color,
        };
        breakdown.push(lang);
      }
    }

    const languages: Languages = {
      languageCount: results.languages.count,
      totalBytes: totalBytes,
      processedDate: new Date().toISOString(),
      breakdown: breakdown,
    };

    const entityResults: EntityResults = {
      entityRef: entityRef,
      results: languages,
    };

    return await this.store.insertEntityResults(entityResults);
  }

  /** @internal */
  async getLinguistResults(dir: string): Promise<Results> {
    const results = await linguist(dir, { ...this.linguistJsOptions });
    return results;
  }
}

export function kindOrDefault(kind?: string[]): string[] {
  if (!kind || kind.length === 0) {
    return ['API', 'Component', 'Template'];
  }
  return kind;
}
