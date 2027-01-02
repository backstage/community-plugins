/*
 * Copyright 2024 The Backstage Authors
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
  ConfigApi,
  createApiRef,
  DiscoveryApi,
  IdentityApi,
} from '@backstage/frontend-plugin-api';

import { ArtifactType, Edge, PageInfo, TagsResponse } from '../types';

const DEFAULT_PROXY_PATH = '/jfrog-artifactory/api';
const MAX_PAGE_SIZE = 200;

export interface JFrogArtifactoryApiV1 {
  getTags(
    image: string,
    target?: string,
    repoFilter?: string,
    artifactType?: ArtifactType,
  ): Promise<TagsResponse>;
}

export const jfrogArtifactoryApiRef =
  createApiRef<JFrogArtifactoryApiV1>().with({
    id: 'plugin.jfrog-artifactory.service',
  });

export type Options = {
  discoveryApi: DiscoveryApi;
  configApi: ConfigApi;
  identityApi: IdentityApi;
};

export class JFrogArtifactoryApiClient implements JFrogArtifactoryApiV1 {
  // @ts-ignore
  private readonly discoveryApi: DiscoveryApi;

  private readonly configApi: ConfigApi;

  private readonly identityApi: IdentityApi;

  constructor(options: Options) {
    this.discoveryApi = options.discoveryApi;
    this.configApi = options.configApi;
    this.identityApi = options.identityApi;
  }

  private async getBaseUrl(target?: string) {
    const proxyPath =
      this.configApi.getOptionalString('jfrogArtifactory.proxyPath') ||
      DEFAULT_PROXY_PATH;
    return `${await this.discoveryApi.getBaseUrl('proxy')}${
      target ?? proxyPath
    }`;
  }

  private async fetcher<T>(url: string, query: string): Promise<T> {
    const { token: idToken } = await this.identityApi.getCredentials();
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(idToken && { Authorization: `Bearer ${idToken}` }),
      },
      method: 'POST',
      body: query,
    });
    if (!response.ok) {
      throw new Error(
        `failed to fetch data, status ${response.status}: ${response.statusText}`,
      );
    }
    return (await response.json()) as T;
  }

  private getSortField(): string {
    const sortField = this.configApi.getOptionalString(
      'jfrogArtifactory.sortField',
    );

    // Only allow valid sort fields
    if (sortField === 'MODIFIED' || sortField === 'NAME_SEMVER') {
      return sortField;
    }

    // Default to NAME_SEMVER if not specified or invalid
    return 'NAME_SEMVER';
  }

  private getRepoFilter(): string | undefined {
    return this.configApi.getOptionalString('jfrogArtifactory.repoFilter');
  }

  private getPageLimit(): number {
    return (
      this.configApi.getOptionalNumber('jfrogArtifactory.pageLimit') || 100
    );
  }

  async getTags(
    image: string,
    target?: string,
    repoFilter?: string,
    artifactType: ArtifactType = 'docker',
  ) {
    const proxyUrl = await this.getBaseUrl(target);
    const pageLimit = this.getPageLimit();

    const filter: any = {
      packageId: `${artifactType}://${image}`,
      name: '*',
      ignorePreRelease: false,
    };

    const repositoryFilter = repoFilter || this.getRepoFilter();
    if (repositoryFilter) {
      filter.repositoriesIn = {
        name: repositoryFilter,
      };
    }

    const edges: Edge[] = [];
    let pageInfo: PageInfo = { hasNextPage: false, endCursor: null };
    let after: string | undefined;

    do {
      const tagQuery = {
        query:
          'query ($filter: VersionFilter!, $first: Int, $after: ID, $orderBy: VersionOrder) { versions (filter: $filter, first: $first, after: $after, orderBy: $orderBy) { edges { node { name, created, modified, package { id }, repos { name, type, leadFilePath }, licenses { name, source }, size, stats { downloadCount }, vulnerabilities { critical, high, medium, low, info, unknown, skipped }, files { name, lead, size, md5, sha1, sha256, mimeType } } } pageInfo { hasNextPage, endCursor } } }',
        variables: {
          filter,
          first: Math.min(MAX_PAGE_SIZE, pageLimit - edges.length),
          after,
          orderBy: {
            field: this.getSortField(),
            direction: 'DESC',
          },
        },
      };

      const response = await this.fetcher<TagsResponse>(
        `${proxyUrl}/metadata/api/v1/query`,
        JSON.stringify(tagQuery),
      );
      const remaining = pageLimit - edges.length;
      edges.push(...response.data.versions.edges.slice(0, remaining));
      pageInfo = response.data.versions.pageInfo;
      after = pageInfo.endCursor ?? undefined;
    } while (edges.length < pageLimit && pageInfo.hasNextPage && after);

    return { data: { versions: { edges, pageInfo } } };
  }
}
