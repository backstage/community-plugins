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

import { ReadUrlResponseFactory } from '@backstage/backend-defaults/urlReader';
import {
  AuthService,
  CacheService,
  DiscoveryService,
  LoggerService,
  UrlReaderService,
} from '@backstage/backend-plugin-api';
import { CatalogService } from '@backstage/plugin-catalog-node';
import {
  ConflictError,
  InputError,
  NotFoundError,
  stringifyError,
} from '@backstage/errors';
import { createHash } from 'node:crypto';
import type { JsonObject } from '@backstage/types';
import { addAbortSignal, type Readable } from 'node:stream';
import {
  TECH_RADAR_ANNOTATION,
  parseRadarDocument,
  type RadarDefinition,
  type RadarWriteInput,
  type TechRadar,
  type TechRadarSummary,
} from '@backstage-community/plugin-tech-radar-common';
import {
  MAX_RADAR_BYTES,
  type RadarSourceConfig,
  parseSourceDocument,
  radarEntitySegments,
  techDocsPathSegments,
  validateRadarUrl,
} from './config';
import type { RadarStore, StoredRadar } from './store';

const READ_TIMEOUT_MS = 10_000;

async function readJson(
  stream: Readable,
  signal: AbortSignal,
): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of addAbortSignal(signal, stream)) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_RADAR_BYTES) {
      throw new Error('Radar response is too large');
    }
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
}

/** Counts entries of inline radars for the switcher; URL radars count later. */
function inlineEntryCount(definition: RadarDefinition): number | undefined {
  if (definition.source.type !== 'inline') {
    return undefined;
  }
  const entries = definition.source.radar.entries;
  return Array.isArray(entries) ? entries.length : undefined;
}

/**
 * Loads radar data from the configured sources and caches the normalized
 * result.
 */
/** Loads radars from configured sources and the store, with caching. @public */
export class RadarDataLoader {
  private readonly definitions: RadarDefinition[];
  private readonly store: RadarStore;
  private readonly cache: CacheService;
  private readonly cacheTtlMs: number;
  private readonly urlReader: UrlReaderService;
  private readonly untrustedUrlReader: RadarSourceConfig['untrustedUrlReader'];
  private readonly readingPolicyRevision: string;
  private readonly discovery: DiscoveryService;
  private readonly catalog: CatalogService;
  private readonly auth: AuthService;
  private readonly logger: LoggerService;

  private constructor(options: {
    definitions: RadarSourceConfig;
    store: RadarStore;
    cache: CacheService;
    cacheTtlMs: number;
    urlReader: UrlReaderService;
    discovery: DiscoveryService;
    catalog: CatalogService;
    auth: AuthService;
    logger: LoggerService;
  }) {
    this.definitions = options.definitions.radars;
    this.untrustedUrlReader = options.definitions.untrustedUrlReader;
    this.readingPolicyRevision = options.definitions.readingPolicyRevision;
    this.store = options.store;
    this.cache = options.cache;
    this.cacheTtlMs = options.cacheTtlMs;
    this.urlReader = options.urlReader;
    this.discovery = options.discovery;
    this.catalog = options.catalog;
    this.auth = options.auth;
    this.logger = options.logger;
  }

  static create(options: {
    definitions: RadarSourceConfig;
    store: RadarStore;
    cache: CacheService;
    cacheTtlMs: number;
    urlReader: UrlReaderService;
    discovery: DiscoveryService;
    catalog: CatalogService;
    auth: AuthService;
    logger: LoggerService;
  }): RadarDataLoader {
    return new RadarDataLoader(options);
  }

  /** Config-defined ids always win over database radars with the same id. */
  private isConfigManaged(id: string): boolean {
    return this.definitions.some(definition => definition.id === id);
  }

  async listRadars(): Promise<TechRadarSummary[]> {
    const stored = await this.store.list();
    return [
      ...this.definitions.map(definition => ({
        id: definition.id,
        title: definition.title,
        description: definition.description,
        entryCount: inlineEntryCount(definition),
        managedBy: 'config' as const,
      })),
      ...stored
        .filter(definition => !this.isConfigManaged(definition.id))
        .map(definition => ({
          id: definition.id,
          title: definition.title,
          description: definition.description,
          entryCount: inlineEntryCount(definition),
          managedBy: 'database' as const,
          createdAt: definition.createdAt,
        })),
    ];
  }

  async getRadarDefinition(id: string): Promise<RadarWriteInput> {
    const definition = await this.findEditableDefinition(id);
    return {
      id: definition.id,
      title: definition.title,
      description: definition.description,
      source:
        definition.source.type === 'inline'
          ? { type: 'inline', document: definition.source.radar }
          : definition.source,
    };
  }

  async createRadar(
    input: RadarWriteInput,
    userIdentity: string,
  ): Promise<TechRadarSummary> {
    if (this.isConfigManaged(input.id)) {
      throw new ConflictError(`A radar with id "${input.id}" already exists`);
    }
    await this.validateWrite(input);
    return this.toSummary(await this.store.create(input, userIdentity));
  }

  async updateRadar(
    id: string,
    input: RadarWriteInput,
  ): Promise<TechRadarSummary> {
    if (this.isConfigManaged(id)) {
      throw new ConflictError(
        `Radar "${id}" is managed by configuration and cannot be edited here`,
      );
    }
    if (this.isConfigManaged(input.id)) {
      throw new ConflictError(`A radar with id "${input.id}" already exists`);
    }
    await this.validateWrite(input);
    return this.toSummary(await this.store.update(id, input));
  }

  async deleteRadar(id: string): Promise<void> {
    if (this.isConfigManaged(id)) {
      throw new ConflictError(
        `Radar "${id}" is managed by configuration and cannot be deleted here`,
      );
    }
    await this.store.remove(id);
  }

  private toSummary(stored: StoredRadar): TechRadarSummary {
    return {
      id: stored.id,
      title: stored.title,
      description: stored.description,
      entryCount: inlineEntryCount(stored),
      managedBy: 'database',
      createdAt: stored.createdAt,
    };
  }

  private async validateWrite(input: RadarWriteInput): Promise<void> {
    if (input.id.length > 255 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.id)) {
      throw new InputError('Invalid radar id');
    }
    const definition: RadarDefinition = {
      ...input,
      source:
        input.source.type === 'inline'
          ? { type: 'inline', radar: input.source.document }
          : { type: 'url', url: validateRadarUrl(input.source.url) },
    };
    parseSourceDocument(
      definition,
      await this.loadSource(definition, this.untrustedUrlReader),
    );
  }

  private async findEditableDefinition(id: string): Promise<StoredRadar> {
    if (this.isConfigManaged(id)) {
      throw new ConflictError(
        `Radar "${id}" is managed by configuration and cannot be edited here`,
      );
    }
    const stored = await this.store.get(id);
    if (!stored) {
      throw new NotFoundError(`No radar found with id "${id}"`);
    }
    return stored;
  }

  async getRadar(id: string): Promise<TechRadar> {
    const configured = this.definitions.find(candidate => candidate.id === id);
    const stored = configured ? undefined : await this.store.get(id);
    let definition = configured ?? stored;
    if (!definition) {
      throw new NotFoundError(`No radar found with id "${id}"`);
    }

    const untrusted = !configured || definition.source.type === 'catalog';
    if (definition.source.type === 'catalog') {
      const url = await this.resolveCatalogAnnotation(
        definition.source.entityRef,
      );
      definition = { ...definition, source: { type: 'url', url } };
    }
    if (definition.source.type === 'url') {
      validateRadarUrl(definition.source.url);
    }

    const managedBy = configured ? 'config' : 'database';
    const cacheKey = `radar:v2:${managedBy}:${id}`;
    // Keep one slot per id. An in-flight read that finishes after an edit can
    // replace the slot, but its old revision can never be a cache hit.
    const radarMeta = {
      id: definition.id,
      title: definition.title,
      description: definition.description,
      managedBy,
    } as const;
    const revision = createHash('sha256')
      .update(
        JSON.stringify([
          stored?.revision ?? definition,
          untrusted ? this.readingPolicyRevision : undefined,
          this.cacheTtlMs,
        ]),
      )
      .digest('hex');
    if (this.cacheTtlMs > 0) {
      try {
        // Cached radars are the JSON wire form; rehydrate dates on hit.
        const cached = await this.cache.get<{ revision?: string }>(cacheKey);
        if (cached?.revision === revision) {
          // Rehydrate through the upstream parser to restore Date objects.
          const { radar: wire } = cached as {
            radar: Parameters<typeof parseRadarDocument>[1];
          };
          const loaderResponse = parseRadarDocument(definition, wire);
          return { ...loaderResponse, ...radarMeta } as TechRadar;
        }
      } catch {
        this.logger.warn('Failed to read Tech Radar cache');
      }
    }

    // The document may use any supported dialect; the upstream parser accepts
    // the loader-response shape (including ISO date strings), so a JSON
    // round-trip rehydrates cached values with Date objects restored.
    const document = parseSourceDocument(
      definition,
      await this.loadSource(
        definition,
        untrusted ? this.untrustedUrlReader : this.urlReader,
      ),
    );
    const radar: TechRadar = { ...radarMeta, ...document };
    const payload = {
      revision,
      radar: JSON.parse(JSON.stringify(radar)),
    };
    if (
      this.cacheTtlMs > 0 &&
      Buffer.byteLength(JSON.stringify(payload)) <= MAX_RADAR_BYTES
    ) {
      try {
        await this.cache.set(cacheKey, payload as unknown as JsonObject, {
          ttl: this.cacheTtlMs,
        });
      } catch {
        this.logger.warn('Failed to write Tech Radar cache');
      }
    }
    return radar;
  }

  private async loadSource(
    definition: RadarDefinition,
    reader: Pick<UrlReaderService, 'readUrl'>,
  ): Promise<unknown> {
    const source = definition.source;

    switch (source.type) {
      case 'inline':
        return source.radar;
      case 'url':
        return this.readJsonFromUrl(definition, source.url, reader);
      case 'techdocs':
        return this.readJsonFromTechDocs(
          definition,
          source.entityRef,
          source.path,
        );
      default:
        throw new InputError(
          `Unsupported radar source type for radar "${definition.id}"`,
        );
    }
  }

  private async readJsonFromUrl(
    definition: RadarDefinition,
    url: string,
    reader: Pick<UrlReaderService, 'readUrl'>,
  ): Promise<unknown> {
    const target = validateRadarUrl(url);
    const signal = AbortSignal.timeout(READ_TIMEOUT_MS);
    // Keep all external reads under Backstage's integration and fetch-reader
    // policies. There is deliberately no fallback to unrestricted fetch.
    try {
      const response = await reader.readUrl(target, { signal });
      if (response.stream) {
        return await readJson(response.stream(), signal);
      }
      const buffer = await response.buffer();
      signal.throwIfAborted();
      if (buffer.length > MAX_RADAR_BYTES) {
        throw new Error('Radar response is too large');
      }
      return JSON.parse(buffer.toString('utf8'));
    } catch (error) {
      throw new InputError(
        `Failed to read radar "${definition.id}" from its URL (${stringifyError(
          error,
        )}). Check Backstage reader access, JSON format, and the ${MAX_RADAR_BYTES}-byte limit.`,
      );
    }
  }

  private async readJsonFromTechDocs(
    definition: RadarDefinition,
    entityRef: string,
    path: string,
  ): Promise<unknown> {
    const segments = [
      ...radarEntitySegments(entityRef),
      ...techDocsPathSegments(path),
    ];
    try {
      const baseUrl = await this.discovery.getBaseUrl('techdocs');
      const url = `${baseUrl.replace(/\/$/, '')}/static/docs/${segments.join(
        '/',
      )}`;
      const { token } = await this.auth.getPluginRequestToken({
        onBehalfOf: await this.auth.getOwnServiceCredentials(),
        targetPluginId: 'techdocs',
      });
      const signal = AbortSignal.timeout(READ_TIMEOUT_MS);
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        redirect: 'error',
        signal,
      });
      if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw new Error(`Request failed with status ${response.status}`);
      }
      const data = await ReadUrlResponseFactory.fromResponse(response);
      const stream = data.stream?.();
      if (!stream) {
        throw new Error('TechDocs response has no stream');
      }
      return await readJson(stream, signal);
    } catch (error) {
      throw new InputError(
        `Failed to read radar "${
          definition.id
        }" from TechDocs (${stringifyError(error)})`,
      );
    }
  }

  private async resolveCatalogAnnotation(entityRef: string): Promise<string> {
    radarEntitySegments(entityRef);
    const entity = await this.catalog.getEntityByRef(entityRef, {
      credentials: await this.auth.getOwnServiceCredentials(),
    });
    if (!entity) {
      throw new NotFoundError(
        `Radar source entity "${entityRef}" was not found in the catalog`,
      );
    }

    const annotation = entity.metadata.annotations?.[TECH_RADAR_ANNOTATION];
    if (!annotation) {
      throw new InputError(
        `Entity "${entityRef}" has no "${TECH_RADAR_ANNOTATION}" annotation pointing at radar data`,
      );
    }

    return validateRadarUrl(annotation);
  }
}
