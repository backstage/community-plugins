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

import { parseEntityRef } from '@backstage/catalog-model';
import { ResponseError } from '@backstage/errors';
import { DiscoveryApi, FetchApi } from '@backstage/frontend-plugin-api';
import {
  ProxmoxEntityDetails,
  ProxmoxGuestDetails,
  ProxmoxInstanceDetails,
  ProxmoxInventory,
  ProxmoxNodeDetails,
  ProxmoxUsageHistory,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxApi } from './ProxmoxApi';

function entityPath(entityRef: string): string {
  const { kind, namespace, name } = parseEntityRef(entityRef);
  return `entities/${[kind.toLocaleLowerCase('en-US'), namespace, name]
    .map(encodeURIComponent)
    .join('/')}`;
}

/** Talks to the HTTP API of the Proxmox backend plugin. */
export class ProxmoxClient implements ProxmoxApi {
  private readonly discoveryApi: DiscoveryApi;
  private readonly fetchApi: FetchApi;

  constructor(options: { discoveryApi: DiscoveryApi; fetchApi: FetchApi }) {
    this.discoveryApi = options.discoveryApi;
    this.fetchApi = options.fetchApi;
  }

  async getEntityDetails(entityRef: string): Promise<ProxmoxEntityDetails> {
    return this.get(`${entityPath(entityRef)}/details`);
  }

  getInventory(): Promise<ProxmoxInventory> {
    return this.get('inventory');
  }

  getInstanceDetails(instance: string): Promise<ProxmoxInstanceDetails> {
    return this.get(`inventory/instances/${encodeURIComponent(instance)}`);
  }

  getNodeDetails(instance: string, node: string): Promise<ProxmoxNodeDetails> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/nodes/${encodeURIComponent(node)}`,
    );
  }

  getGuestDetails(
    instance: string,
    vmid: number,
  ): Promise<ProxmoxGuestDetails> {
    return this.get(
      `inventory/instances/${encodeURIComponent(instance)}/guests/${vmid}`,
    );
  }

  async getEntityUsageHistory(entityRef: string): Promise<ProxmoxUsageHistory> {
    return this.get(`${entityPath(entityRef)}/usage`);
  }

  async getEntityGuestDetails(
    entityRef: string,
    vmid: number,
  ): Promise<ProxmoxGuestDetails> {
    return this.get(`${entityPath(entityRef)}/guests/${vmid}/details`);
  }

  async getEntityGuestUsageHistory(
    entityRef: string,
    vmid: number,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(`${entityPath(entityRef)}/guests/${vmid}/usage`);
  }

  getInstanceUsageHistory(instance: string): Promise<ProxmoxUsageHistory> {
    return this.get(
      `inventory/instances/${encodeURIComponent(instance)}/usage`,
    );
  }

  getNodeUsageHistory(
    instance: string,
    node: string,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/nodes/${encodeURIComponent(node)}/usage`,
    );
  }

  getGuestUsageHistory(
    instance: string,
    vmid: number,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/guests/${vmid}/usage`,
    );
  }

  private async get<T>(path: string): Promise<T> {
    const baseUrl = await this.discoveryApi.getBaseUrl('proxmox');
    const response = await this.fetchApi.fetch(`${baseUrl}/${path}`);
    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }
    return response.json();
  }
}
