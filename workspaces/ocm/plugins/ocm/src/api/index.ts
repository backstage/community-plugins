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
import { ErrorResponseBody } from '@backstage/errors';
import { createApiRef, FetchApi } from '@backstage/frontend-plugin-api';

import { Cluster } from '@backstage-community/plugin-ocm-common';

export interface OcmApiV1 {
  getClusters(): Promise<Cluster[] | ErrorResponseBody>;
  getClusterByName(
    providerId: string,
    name: string,
  ): Promise<Cluster | ErrorResponseBody>;
}

export type Options = {
  fetchApi: FetchApi;
};

export const OcmApiRef = createApiRef<OcmApiV1>().with({
  id: 'plugin.ocm.service',
});

export class OcmApiClient implements OcmApiV1 {
  private readonly fetchApi: FetchApi;

  constructor(options: Options) {
    this.fetchApi = options.fetchApi;
  }

  private async clusterApiFetchCall(params?: string): Promise<any> {
    const jsonResponse = await this.fetchApi.fetch(
      `plugin://ocm/status${params || ''}`,
    );
    return jsonResponse.json();
  }

  getClusters(): Promise<ErrorResponseBody | Cluster[]> {
    return this.clusterApiFetchCall();
  }
  getClusterByName(
    providerId: string,
    name: string,
  ): Promise<Cluster | ErrorResponseBody> {
    return this.clusterApiFetchCall(`/${providerId}/${name}`);
  }
}
