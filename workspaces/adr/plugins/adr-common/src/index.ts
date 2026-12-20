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
/**
 * Common types and functionalities for the ADR plugin.
 * @packageDocumentation
 */
import { Entity, getEntitySourceLocation } from '@backstage/catalog-model';
import { ScmIntegrationRegistry } from '@backstage/integration';
import parseGitUrl from 'git-url-parse';

export * from './search';

/**
 * ADR plugin annotation.
 * @public
 */
export const ANNOTATION_ADR_LOCATION = 'backstage.io/adr-location';

/**
 * Utility function to get the value of an entity ADR annotation.
 * @public
 */
const getAdrLocationDir = (entity: Entity) =>
  entity.metadata.annotations?.[ANNOTATION_ADR_LOCATION]?.trim();

/**
 * Utility function to determine if the given entity has ADRs.
 * @public
 */
export const isAdrAvailable = (entity: Entity) =>
  Boolean(getAdrLocationDir(entity));

const BITBUCKET_SERVER_REPO_PATH =
  /^(.*?\/(?:projects|users)\/[^/]+\/repos\/[^/]+)(\/.*)?$/;
const BITBUCKET_SERVER_FILE_PATH_TYPE = /^\/(?:browse|raw|src)(?:\/|$)/;

/**
 * Bitbucket Server URLs only point at repository content when they include a
 * `/browse/` (or `/raw/`, `/src/`) segment. Entity source locations that point
 * at the repository root without it would otherwise resolve to URLs that the
 * Bitbucket Server URL reader rejects, so add the missing segment.
 */
const getSourceLocationBase = (
  entity: Entity,
  scmIntegration: ScmIntegrationRegistry,
) => {
  const base = getEntitySourceLocation(entity).target;
  if (scmIntegration.byUrl(base)?.type !== 'bitbucketServer') {
    return base;
  }

  const url = new URL(base);
  const match = url.pathname.match(BITBUCKET_SERVER_REPO_PATH);
  if (!match) {
    return base;
  }

  const [, repoPath, rest = ''] = match;
  if (BITBUCKET_SERVER_FILE_PATH_TYPE.test(rest)) {
    return base;
  }

  url.pathname = `${repoPath}/browse${rest || '/'}`;
  return url.toString();
};

const getPathSegments = (pathname: string) =>
  pathname.split('/').filter(Boolean);

/**
 * Extracts the repository path of a URL following the URL format of the
 * integration that handles it.
 */
const getIntegrationRepositoryPath = (
  url: URL,
  scmIntegration: ScmIntegrationRegistry,
): string | undefined => {
  const integration = scmIntegration.byUrl(url.href);
  switch (integration?.type) {
    case 'github':
    case 'bitbucketCloud': {
      const [owner, name] = getPathSegments(url.pathname);
      return owner && name ? `${owner}/${name}` : undefined;
    }
    case 'bitbucketServer': {
      const match = url.pathname.match(
        /^(.*?\/(?:projects|users)\/[^/]+\/repos\/[^/]+)(?:\/|$)/,
      );
      return match?.[1];
    }
    case 'gitlab': {
      const index = url.pathname.indexOf('/-/');
      return index > 0 ? url.pathname.slice(0, index) : undefined;
    }
    case 'gitea': {
      const baseUrl = scmIntegration.gitea.byUrl(url.href)?.config.baseUrl;
      const basePath = baseUrl
        ? new URL(baseUrl).pathname.replace(/\/$/, '')
        : '';
      if (!url.pathname.startsWith(`${basePath}/`)) {
        return undefined;
      }
      const [owner, name] = getPathSegments(
        url.pathname.slice(basePath.length),
      );
      return owner && name ? `${owner}/${name}` : undefined;
    }
    case 'azure': {
      const parts = url.pathname.split('/');
      const gitIndex = [2, 3, 4].find(index => parts[index] === '_git');
      return gitIndex && parts[gitIndex + 1]
        ? parts.slice(0, gitIndex + 2).join('/')
        : undefined;
    }
    default:
      return undefined;
  }
};

/**
 * Returns a key identifying the repository of a URL. Both the URL format of
 * the integration and the generic Git URL parser used by URL readers must
 * agree on the repository.
 */
const getRepositoryKey = (
  url: string,
  scmIntegration: ScmIntegrationRegistry,
) => {
  try {
    const parsedUrl = new URL(url);
    const repositoryPath = getIntegrationRepositoryPath(
      parsedUrl,
      scmIntegration,
    );
    const { owner, name } = parseGitUrl(parsedUrl.href);
    if (!repositoryPath || !owner || !name) {
      return undefined;
    }
    return [parsedUrl.host, repositoryPath, `${owner}/${name}`]
      .join('|')
      .toLocaleLowerCase('en-US');
  } catch {
    return undefined;
  }
};

/**
 * Utility function to determine if a URL points at the same repository as
 * the entity source location.
 * @public
 */
export const isUrlInEntityRepository = (
  entity: Entity,
  scmIntegration: ScmIntegrationRegistry,
  url: string,
) => {
  const entityRepository = getRepositoryKey(
    getSourceLocationBase(entity, scmIntegration),
    scmIntegration,
  );
  return (
    entityRepository !== undefined &&
    entityRepository === getRepositoryKey(url, scmIntegration)
  );
};

const isSafeRelativePath = (filePath: string) => {
  let decoded = filePath;
  let previous;
  do {
    previous = decoded;
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      return false;
    }
  } while (decoded !== previous);

  if (
    /^[a-z][a-z\d+.-]*:/i.test(decoded) ||
    /[\\?#]/.test(decoded) ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001f\u007f]/.test(decoded)
  ) {
    return false;
  }
  return decoded
    .split('/')
    .every(segment => segment !== '..' && segment !== '.');
};

/**
 * Utility function to extract the ADR location URL from an entity based off
 * its ADR annotation and relative to the entity source location.
 *
 * The ADR location must be in the same repository as the entity source
 * location, and the optional ADR file path must be a relative path inside
 * the ADR location.
 * @public
 */
export const getAdrLocationUrl = (
  entity: Entity,
  scmIntegration: ScmIntegrationRegistry,
  adrFilePath?: String,
) => {
  if (!isAdrAvailable(entity)) {
    throw new Error(`Missing ADR annotation: ${ANNOTATION_ADR_LOCATION}`);
  }

  let url = getAdrLocationDir(entity)!.replace(/\/$/, '');

  if (adrFilePath) {
    const filePath = adrFilePath.toString().replace(/^\/+/, '');
    if (!filePath || !isSafeRelativePath(filePath)) {
      throw new Error(`Invalid ADR file path: ${adrFilePath}`);
    }
    url = `${url}/${filePath}`;
  }

  const resolvedUrl = scmIntegration.resolveUrl({
    url,
    base: getSourceLocationBase(entity, scmIntegration),
  });

  if (!isUrlInEntityRepository(entity, scmIntegration, resolvedUrl)) {
    throw new Error(
      `The ${ANNOTATION_ADR_LOCATION} annotation must point to a location in the same repository as the entity source location`,
    );
  }

  return resolvedUrl;
};

/**
 * File path filter function type for ADR filenames
 * @public
 */
export type AdrFilePathFilterFn = (path: string) => boolean;

/**
 * File path filter for MADR filename formats
 * @public
 */
export const madrFilePathFilter: AdrFilePathFilterFn = (path: string) =>
  /^(?:.*\/)?\d{4}-.+\.md$/.test(path);
