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
  ProxmoxAccess,
  ProxmoxCapacity,
  ProxmoxEntityDetails,
  ProxmoxGuestDetails,
  ProxmoxGuestInfo,
  ProxmoxGuestProtection,
  ProxmoxInstanceDetails,
  ProxmoxInstanceHealth,
  ProxmoxInventory,
  ProxmoxMaintenance,
  ProxmoxOsTemplateList,
  ProxmoxPoolList,
  ProxmoxNodeDetails,
  ProxmoxPowerAction,
  ProxmoxPowerResult,
  ProxmoxReport,
  ProxmoxTaskList,
  ProxmoxUsageHistory,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxApi } from './ProxmoxApi';

function entityPath(entityRef: string): string {
  const { kind, namespace, name } = parseEntityRef(entityRef);
  return `entities/${[kind.toLocaleLowerCase('en-US'), namespace, name]
    .map(encodeURIComponent)
    .join('/')}`;
}

/** Asks for a timeframe other than the last hour, which is the default. */
const timeframeQuery = (timeframe?: ProxmoxUsageTimeframe) =>
  timeframe && timeframe !== 'hour' ? `?timeframe=${timeframe}` : '';

/** Asks for the tasks that did not succeed only. */
const errorsQuery = (options?: { errorsOnly?: boolean }) =>
  options?.errorsOnly ? '?errors=true' : '';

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

  getInventory(options?: { fresh?: boolean }): Promise<ProxmoxInventory> {
    return this.get(options?.fresh ? 'inventory?fresh=true' : 'inventory');
  }

  getAccess(): Promise<ProxmoxAccess> {
    return this.get('access');
  }

  getPools(): Promise<ProxmoxPoolList> {
    return this.get('inventory/pools');
  }

  getOsTemplates(): Promise<ProxmoxOsTemplateList> {
    return this.get('inventory/os-templates');
  }

  getReport(): Promise<ProxmoxReport> {
    return this.get('reports');
  }

  getCapacity(): Promise<ProxmoxCapacity> {
    return this.get('capacity');
  }

  getMaintenance(): Promise<ProxmoxMaintenance> {
    return this.get('maintenance');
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

  async getEntityUsageHistory(
    entityRef: string,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(
      `${entityPath(entityRef)}/usage${timeframeQuery(timeframe)}`,
    );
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
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(
      `${entityPath(entityRef)}/guests/${vmid}/usage${timeframeQuery(
        timeframe,
      )}`,
    );
  }

  getInstanceUsageHistory(
    instance: string,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/usage${timeframeQuery(timeframe)}`,
    );
  }

  getNodeUsageHistory(
    instance: string,
    node: string,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/nodes/${encodeURIComponent(node)}/usage${timeframeQuery(timeframe)}`,
    );
  }

  getGuestUsageHistory(
    instance: string,
    vmid: number,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/guests/${vmid}/usage${timeframeQuery(timeframe)}`,
    );
  }

  async getEntityGuestInfo(
    entityRef: string,
    vmid?: number,
  ): Promise<ProxmoxGuestInfo> {
    return this.get(
      `${entityPath(entityRef)}${
        vmid === undefined ? '' : `/guests/${vmid}`
      }/guest-info`,
    );
  }

  getGuestInfo(instance: string, vmid: number): Promise<ProxmoxGuestInfo> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/guests/${vmid}/guest-info`,
    );
  }

  async getEntityGuestProtection(
    entityRef: string,
    vmid?: number,
  ): Promise<ProxmoxGuestProtection> {
    return this.get(
      `${entityPath(entityRef)}${
        vmid === undefined ? '' : `/guests/${vmid}`
      }/protection`,
    );
  }

  getGuestProtection(
    instance: string,
    vmid: number,
  ): Promise<ProxmoxGuestProtection> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/guests/${vmid}/protection`,
    );
  }

  async getEntityHealth(entityRef: string): Promise<ProxmoxInstanceHealth> {
    return this.get(`${entityPath(entityRef)}/health`);
  }

  getInstanceHealth(instance: string): Promise<ProxmoxInstanceHealth> {
    return this.get(
      `inventory/instances/${encodeURIComponent(instance)}/health`,
    );
  }

  async getEntityTasks(
    entityRef: string,
    options?: { vmid?: number; errorsOnly?: boolean },
  ): Promise<ProxmoxTaskList> {
    return this.get(
      `${entityPath(entityRef)}${
        options?.vmid === undefined ? '' : `/guests/${options.vmid}`
      }/tasks${errorsQuery(options)}`,
    );
  }

  getGuestTasks(
    instance: string,
    vmid: number,
    options?: { errorsOnly?: boolean },
  ): Promise<ProxmoxTaskList> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/guests/${vmid}/tasks${errorsQuery(options)}`,
    );
  }

  getNodeTasks(
    instance: string,
    node: string,
    options?: { errorsOnly?: boolean },
  ): Promise<ProxmoxTaskList> {
    return this.get(
      `inventory/instances/${encodeURIComponent(
        instance,
      )}/nodes/${encodeURIComponent(node)}/tasks${errorsQuery(options)}`,
    );
  }

  async setEntityGuestPower(
    entityRef: string,
    action: ProxmoxPowerAction,
    vmid?: number,
  ): Promise<ProxmoxPowerResult> {
    return this.post(
      `${entityPath(entityRef)}${
        vmid === undefined ? '' : `/guests/${vmid}`
      }/power`,
      { action },
    );
  }

  setGuestPower(
    instance: string,
    vmid: number,
    action: ProxmoxPowerAction,
  ): Promise<ProxmoxPowerResult> {
    return this.post(
      `instances/${encodeURIComponent(instance)}/guests/${vmid}/power`,
      { action },
    );
  }

  private get<T>(path: string): Promise<T> {
    return this.request(path);
  }

  private post<T>(path: string, body: object): Promise<T> {
    return this.request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const baseUrl = await this.discoveryApi.getBaseUrl('proxmox');
    const response = await this.fetchApi.fetch(
      `${baseUrl}/${path}`,
      ...(init ? [init] : []),
    );
    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }
    return response.json();
  }
}
