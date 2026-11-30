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

import { FetchUrlReader } from '@backstage/backend-defaults/urlReader';
import type { UrlReaderService } from '@backstage/backend-plugin-api';
import { parseEntityRef } from '@backstage/catalog-model';
import { Config, ConfigReader } from '@backstage/config';
import { InputError, isError } from '@backstage/errors';
import { createHash } from 'node:crypto';
import {
  parseRadarDocument,
  techRadarConfigSchema,
  type RadarDefinition,
} from '@backstage-community/plugin-tech-radar-common';

/** Maximum serialized radar document size in bytes. @public */
export const MAX_RADAR_BYTES = 2 * 1024 * 1024;

/** Validates a radar source URL. @public */
export function validateRadarUrl(value: string): string {
  let url: URL;
  try {
    if (!/^https?:\/\/[^/?#]+/i.test(value) || /[\s\\\p{Cc}]/u.test(value)) {
      throw new Error('Invalid URL syntax');
    }
    url = new URL(value);
  } catch {
    throw new InputError('Radar source must be an absolute HTTP(S) URL');
  }
  if (url.username || url.password || value.includes('#')) {
    throw new InputError(
      'Radar source URL must not contain credentials or a fragment',
    );
  }
  return url.href;
}

/** Validates and splits a catalog entity ref into segments. @public */
export function radarEntitySegments(entityRef: string): string[] {
  if (!/^[a-z0-9_.-]+:[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(entityRef)) {
    throw new InputError(
      'Radar source must use a full entity reference (kind:namespace/name)',
    );
  }
  const { kind, namespace, name } = parseEntityRef(entityRef);
  const segments = [kind, namespace, name];
  if (segments.some(segment => segment === '.' || segment === '..')) {
    throw new InputError('Invalid radar source entity reference');
  }
  return segments.map(segment => encodeURIComponent(segment.toLowerCase()));
}

/** Validates and splits a techdocs-relative path into segments. @public */
export function techDocsPathSegments(path: string): string[] {
  // Accept literal relative paths, not already URL-encoded paths.
  const segments = path.split('/');
  if (
    /[\\%?#\p{Cc}]/u.test(path) ||
    segments.some(segment => !segment || segment === '.' || segment === '..')
  ) {
    throw new InputError(
      'TechDocs radar source must use a relative document path',
    );
  }
  return segments.map(encodeURIComponent);
}

/** Validates and parses a radar document for a definition. @public */
export function parseSourceDocument(
  definition: RadarDefinition,
  document: unknown,
) {
  if (
    typeof document !== 'object' ||
    document === null ||
    Array.isArray(document)
  ) {
    throw new InputError(
      `Invalid radar document for "${definition.id}": expected a JSON object`,
    );
  }
  try {
    if (
      definition.source.type === 'inline' &&
      Buffer.byteLength(JSON.stringify(document)) > MAX_RADAR_BYTES
    ) {
      throw new InputError(
        `Radar document exceeds the ${MAX_RADAR_BYTES}-byte limit`,
      );
    }
    const { id, title, description } = definition;
    return parseRadarDocument({ id, title, description }, document);
  } catch (error) {
    if (isError(error) && error.name === 'InputError') {
      throw error;
    }
    throw new InputError(
      `Invalid radar document for "${definition.id}": ${
        isError(error) ? error.message : 'unknown error'
      }`,
    );
  }
}

/** Configured radars plus the reader policy they load under. @public */
export type RadarSourceConfig = {
  radars: RadarDefinition[];
  untrustedUrlReader: Pick<UrlReaderService, 'readUrl'>;
  readingPolicyRevision: string;
};

/** Validates configured radars and constructs the allowlist-only URL reader.  *
 * @public
 */
export function readRadarDefinitions(config: Config): RadarSourceConfig {
  const radarConfigs = config.getOptionalConfigArray('techRadar.radars') ?? [];

  // Upstream compatibility: the legacy single-radar `techRadar.url` config
  // becomes an implicit config-defined radar named "default".
  const legacyUrl = config.getOptionalString('techRadar.url');
  if (legacyUrl) {
    radarConfigs.push(
      new ConfigReader({
        id: 'default',
        title: 'Tech Radar',
        source: { type: 'url', url: legacyUrl },
      }),
    );
  }

  const definitions = radarConfigs.map(radarConfig => {
    const sourceType = radarConfig.getString('source.type');
    const source: Record<string, unknown> = { type: sourceType };

    switch (sourceType) {
      case 'url':
        source.url = radarConfig.getString('source.url');
        break;
      case 'inline':
        source.radar = radarConfig.get('source.radar');
        break;
      case 'techdocs':
        source.entityRef = radarConfig.getString('source.entityRef');
        source.path = radarConfig.getString('source.path');
        break;
      case 'catalog':
        source.entityRef = radarConfig.getString('source.entityRef');
        break;
      default:
        throw new Error(
          `Invalid techRadar.radars source type "${sourceType}", expected one of "url", "inline", "techdocs", "catalog"`,
        );
    }

    return {
      id: radarConfig.getString('id'),
      title: radarConfig.getString('title'),
      description: radarConfig.getOptionalString('description'),
      source,
    };
  });

  const parsed = techRadarConfigSchema.safeParse({ radars: definitions });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new Error(
      `Invalid techRadar.radars configuration at ${issue.path.join('.')}: ${
        issue.message
      }`,
    );
  }

  // A duplicated id would make radars ambiguous for both the API and URLs.
  const ids = new Set<string>();
  for (const radar of parsed.data.radars) {
    if (ids.has(radar.id)) {
      throw new Error(
        `Duplicate radar id "${radar.id}" in techRadar.radars configuration`,
      );
    }
    ids.add(radar.id);
    const { source } = radar;
    try {
      switch (source.type) {
        case 'inline':
          parseSourceDocument(radar, source.radar);
          break;
        case 'url':
          source.url = validateRadarUrl(source.url);
          break;
        case 'techdocs':
          techDocsPathSegments(source.path);
          radarEntitySegments(source.entityRef);
          break;
        case 'catalog':
          radarEntitySegments(source.entityRef);
          break;
        default:
          throw new InputError('Unsupported radar source');
      }
    } catch (error) {
      throw new Error(
        `Invalid source for configured radar "${radar.id}": ${error}`,
      );
    }
  }

  const allow = config.getOptionalConfigArray('backend.reading.allow') ?? [];
  return {
    radars: parsed.data.radars,
    // Unlike the core reader, this reader never uses integration credentials.
    untrustedUrlReader: FetchUrlReader.fromConfig(config),
    readingPolicyRevision: createHash('sha256')
      .update(
        JSON.stringify(
          allow.map(rule => [
            rule.getString('host'),
            rule.getOptionalStringArray('paths'),
          ]),
        ),
      )
      .digest('hex'),
  };
}

/**
 * Cache TTL for loaded radar data, in milliseconds. Configurable through
 * `techRadar.cacheTtl.seconds`, defaults to one hour.
 *
 * @public
 */
export function readCacheTtl(config: Config): number {
  const seconds =
    config.getOptionalNumber('techRadar.cacheTtl.seconds') ?? 3600;
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > 86_400) {
    throw new Error(
      'techRadar.cacheTtl.seconds must be an integer between 0 and 86400',
    );
  }
  return seconds * 1000;
}
