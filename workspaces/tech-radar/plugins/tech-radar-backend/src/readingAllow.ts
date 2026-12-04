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
import type { UrlReaderService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { NotAllowedError } from '@backstage/errors';
import posix from 'node:path/posix';

export interface ReadingAllowRule {
  host: string;
  paths?: string[];
}

/** Parses `backend.reading.allow` into host/path rules. */
export function parseReadingAllow(config: Config): ReadingAllowRule[] {
  return (config.getOptionalConfigArray('backend.reading.allow') ?? []).map(
    rule => ({
      host: rule.getString('host'),
      paths: rule.getOptionalStringArray('paths'),
    }),
  );
}

/**
 * Mirrors the core UrlReader predicate semantics: exact hostnames or leading
 * '*.' subdomain wildcards, an optional port, and optional path prefixes
 * matched at segment boundaries.
 */
export function isReadingAllowed(rules: ReadingAllowRule[], url: URL): boolean {
  const targetPath = posix.normalize(url.pathname);
  for (const rule of rules) {
    const [hostname, port] = rule.host.split(':');
    const hostOk = hostname.startsWith('*.')
      ? url.hostname.endsWith(hostname.slice(1))
      : url.hostname === hostname;
    if (!hostOk) {
      continue;
    }
    const portOk = port ? url.port === port : url.port === '';
    if (!portOk) {
      continue;
    }
    if (rule.paths) {
      const pathOk = rule.paths.some(allowedPath => {
        const prefix = allowedPath.endsWith('/')
          ? allowedPath
          : `${allowedPath}/`;
        return targetPath === allowedPath || targetPath.startsWith(prefix);
      });
      if (!pathOk) {
        continue;
      }
    }
    return true;
  }
  return false;
}

/**
 * Reader for radar URLs supplied outside configuration (UI creates, catalog
 * annotations). A URL is read only when its host is explicitly allowlisted
 * in `backend.reading.allow`, and the read itself is delegated to the core
 * UrlReader so operator-allowlisted hosts can use integration credentials.
 * Unallowlisted hosts are always denied, whatever credentials exist.
 */
export class ReadingAllowlistGateReader
  implements Pick<UrlReaderService, 'readUrl'>
{
  readonly #reader: UrlReaderService;
  readonly #rules: ReadingAllowRule[];

  constructor(reader: UrlReaderService, rules: ReadingAllowRule[]) {
    this.#reader = reader;
    this.#rules = rules;
  }

  async readUrl(
    url: string,
    options?: Parameters<UrlReaderService['readUrl']>[1],
  ) {
    if (!isReadingAllowed(this.#rules, new URL(url))) {
      throw new NotAllowedError(
        `URL not allowed by backend.reading.allow configuration: ${url}`,
      );
    }
    return this.#reader.readUrl(url, options);
  }
}
