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
import {
  replaceGitLabUrlType,
  ScmIntegrationRegistry,
} from '@backstage/integration';
import parseGitUrl from 'git-url-parse';

export * from './search';

/**
 * ADR plugin annotation.
 * @public
 */
export const ANNOTATION_ADR_LOCATION = 'backstage.io/adr-location';

/**
 * ADR plugin annotation to show the ADRs of another entity.
 * @public
 */
export const ANNOTATION_ADR_ENTITY = 'backstage.io/adr-entity';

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
const BITBUCKET_SERVER_CLONE_PATH =
  /^(.*?)\/scm\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/;

/**
 * Bitbucket Server URLs only point at repository content when they include a
 * `/browse/` (or `/raw/`, `/src/`) segment. Entity source locations that point
 * at the repository root without it would otherwise resolve to URLs that the
 * Bitbucket Server URL reader rejects, so add the missing segment. Clone URLs
 * such as `/scm/<project>/<repo>.git` are turned into the equivalent
 * repository URL first.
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
    const clone = url.pathname.match(BITBUCKET_SERVER_CLONE_PATH);
    if (!clone) {
      return base;
    }
    // Personal repositories are cloned from /scm/~<user>/<repo>.git
    const [, contextPath, key, repo] = clone;
    url.pathname = key.startsWith('~')
      ? `${contextPath}/users/${key.slice(1)}/repos/${repo}/browse/`
      : `${contextPath}/projects/${key}/repos/${repo}/browse/`;
    return url.toString();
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

const decodeSegment = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    // Keep segments with a literal `%` as they are
    return segment;
  }
};

/**
 * Parses a URL with the generic Git URL parser used by URL readers. The
 * parser cannot decode a literal `%` that does not start an escape sequence,
 * as in file names such as `0001-50%-done.md`, so those are escaped first.
 */
const parseGitUrlLiterally = (href: string) =>
  parseGitUrl(href.replace(/%(?![\da-f]{2})/gi, '%25'));

/** Clone URLs end the repository name with `.git` */
const stripGitSuffix = (name: string) => name.replace(/\.git$/i, '');

type IntegrationRepository = {
  /** The repository path following the URL format of the integration. */
  path: string;
  /**
   * The `owner/name` the generic Git URL parser must agree with, for
   * integrations whose URL readers rely on that parser.
   */
  ownerAndName?: string;
};

/**
 * Extracts the repository of a URL following the URL format of the
 * integration that handles it.
 */
const getIntegrationRepository = (
  url: URL,
  scmIntegration: ScmIntegrationRegistry,
): IntegrationRepository | undefined => {
  const integration = scmIntegration.byUrl(url.href);
  switch (integration?.type) {
    case 'github':
    case 'bitbucketCloud': {
      const [owner, segment] = getPathSegments(url.pathname);
      const name = segment && stripGitSuffix(segment);
      return owner && name
        ? { path: `${owner}/${name}`, ownerAndName: `${owner}/${name}` }
        : undefined;
    }
    case 'bitbucketServer': {
      const match = url.pathname.match(
        /^(.*?)\/(projects|users)\/([^/]+)\/repos\/([^/]+)(?:\/|$)/,
      );
      if (!match) {
        return undefined;
      }
      const [, contextPath, kind, key, name] = match;
      // Personal repositories are available both as /users/<user> and
      // /projects/~<user>
      const owner = kind === 'users' ? `~${key}` : key;
      return {
        path: `${contextPath}/projects/${owner}/repos/${name}`,
        ownerAndName: `${owner}/${name}`,
      };
    }
    case 'gitlab': {
      // Repository URLs separate the project path with `/-/`. Other URLs
      // either use the legacy `/blob/` or `/tree/` format or point at the
      // project itself. As groups and projects may be named `blob` or `tree`,
      // the generic Git URL parser used by the GitLab URL reader tells them
      // apart, and must still agree on the project of legacy URLs.
      const dashSeparator = url.pathname.match(/\/-\//);
      let separator = dashSeparator;
      if (!separator) {
        const { ref, filepath } = parseGitUrlLiterally(url.href);
        separator =
          ref || filepath ? url.pathname.match(/\/(?:blob|tree)\//) : null;
      }
      let path = (
        separator?.index !== undefined
          ? url.pathname.slice(0, separator.index)
          : url.pathname
      ).replace(/^\/+|\/+$/g, '');
      // The GitLab URL reader reads files from the project before the first
      // `/blob/` of the URL, which must be the same project
      let isFileUrl = false;
      if (dashSeparator) {
        isFileUrl = url.pathname.startsWith('/-/blob/', dashSeparator.index);
      } else if (separator) {
        isFileUrl = url.pathname.includes('/blob/');
      }
      if (isFileUrl) {
        const readerPath = url.pathname
          .split('/-/blob/')[0]
          .split('/blob/')[0]
          .replace(/^\/+|\/+$/g, '');
        if (readerPath !== path) {
          return undefined;
        }
      }
      path = stripGitSuffix(path);
      return path ? { path, ownerAndName: path } : undefined;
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
      // Gitea URL readers only use the Gitea URL format, which takes the
      // owner and name right after the base path of the Gitea instance
      return owner && name
        ? { path: `${owner}/${stripGitSuffix(name)}` }
        : undefined;
    }
    case 'azure': {
      // Azure DevOps URL readers only use the Azure URL format, which also
      // supports compact URLs and Azure DevOps Server collections such as
      // /tfs/collection
      // The reader decodes path segments before looking for `_git`, while the
      // repository key decodes the kept segments itself
      const parts = url.pathname.split('/');
      const isGit = (index: number) =>
        decodeSegment(parts[index] ?? '') === '_git';
      let repositoryParts: (string | undefined)[] = [];
      if (url.host.endsWith('.visualstudio.com') && isGit(2)) {
        repositoryParts = [parts[1], parts[3]];
      } else if (isGit(2)) {
        // Compact URLs use the repository name as the project name
        repositoryParts = [parts[1], parts[3], parts[3]];
      } else if (isGit(3)) {
        repositoryParts = [parts[1], parts[2], parts[4]];
      } else if (isGit(4)) {
        repositoryParts = [parts[1], parts[2], parts[3], parts[5]];
      }
      return repositoryParts.length && repositoryParts.every(Boolean)
        ? { path: repositoryParts.join('/') }
        : undefined;
    }
    default:
      return undefined;
  }
};

/**
 * Normalizes a repository identity for comparison, decoding each path segment
 * the same way the generic Git URL parser does.
 */
const normalizeOwnerAndName = (ownerAndName: string) =>
  ownerAndName
    .split('/')
    .map(decodeSegment)
    .join('/')
    .toLocaleLowerCase('en-US');

/**
 * Returns a key identifying the repository of a URL. The URL format of the
 * integration and the generic Git URL parser used by URL readers must agree
 * on the repository, otherwise no key is returned.
 */
const getRepositoryKey = (
  url: string,
  scmIntegration: ScmIntegrationRegistry,
) => {
  try {
    const parsedUrl = new URL(url);
    const repository = getIntegrationRepository(parsedUrl, scmIntegration);
    if (!repository) {
      return undefined;
    }
    if (repository.ownerAndName !== undefined) {
      const { owner, name } = parseGitUrlLiterally(parsedUrl.href);
      if (
        !owner ||
        !name ||
        normalizeOwnerAndName(repository.ownerAndName) !==
          normalizeOwnerAndName(`${owner}/${name}`)
      ) {
        return undefined;
      }
    }
    // The origin includes the scheme, so an `https` repository never matches
    // an `http` URL
    return `${parsedUrl.origin}|${normalizeOwnerAndName(repository.path)}`;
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

/** File paths still encoded after this many decoding passes are refused */
const MAX_DECODING_PASSES = 5;

const isSafeRelativePath = (filePath: string) => {
  // Decode every percent-encoded byte, leaving a literal `%` that does not
  // start an escape sequence untouched, until nothing is left to decode
  let decoded = filePath;
  for (let pass = 0; ; pass++) {
    const next = decoded.replace(/%([\da-f]{2})/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
    if (next === decoded) {
      break;
    }
    if (pass === MAX_DECODING_PASSES) {
      return false;
    }
    decoded = next;
  }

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
    .map(segment => segment.trim())
    .every(segment => segment !== '..' && segment !== '.');
};

const isRelativeLocation = (location: string) => {
  try {
    return !new URL(location).protocol;
  } catch {
    return true;
  }
};

/**
 * GitLab URLs that point at the project itself do not name a branch, so
 * relative locations cannot be resolved against them.
 */
const isGitlabRootUrl = (
  url: string,
  scmIntegration: ScmIntegrationRegistry,
) => {
  if (
    scmIntegration.byUrl(url)?.type !== 'gitlab' ||
    /\/-\//.test(new URL(url).pathname)
  ) {
    return false;
  }
  try {
    const { ref, filepath } = parseGitUrlLiterally(url);
    return !ref && !filepath;
  } catch {
    return false;
  }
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

  const base = getSourceLocationBase(entity, scmIntegration);
  // Return the same normalized URL that is checked, so that URL readers never
  // see segments such as `..` that the check has already resolved
  let resolvedUrl: string;
  try {
    resolvedUrl = new URL(scmIntegration.resolveUrl({ url, base })).toString();
  } catch {
    throw new Error(`Invalid ${ANNOTATION_ADR_LOCATION} annotation`);
  }
  // The GitLab URL reader only reads files from `/-/blob/` URLs
  if (adrFilePath && scmIntegration.byUrl(resolvedUrl)?.type === 'gitlab') {
    resolvedUrl = replaceGitLabUrlType(resolvedUrl, 'blob');
  }

  if (!isUrlInEntityRepository(entity, scmIntegration, resolvedUrl)) {
    if (isRelativeLocation(url) && isGitlabRootUrl(base, scmIntegration)) {
      throw new Error(
        `The entity source location must include a branch, such as /-/tree/main/, to resolve a relative ${ANNOTATION_ADR_LOCATION} annotation for GitLab. Add the branch to the source location or use a full URL in the annotation`,
      );
    }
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
