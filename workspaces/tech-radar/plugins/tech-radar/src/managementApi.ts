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
import { ResponseError } from '@backstage/errors';
import type {
  RadarWriteInput,
  TechRadar,
  TechRadarSummary,
} from '@backstage-community/plugin-tech-radar-common';
import type { DiscoveryApi, FetchApi } from '@backstage/frontend-plugin-api';

/** Extends the upstream API with multi-radar management. @public */
export interface TechRadarManagementApi {
  listRadars(): Promise<TechRadarSummary[]>;
  getRadar(id: string): Promise<TechRadar>;
  getRadarDefinition(id: string): Promise<RadarWriteInput>;
  createRadar(input: RadarWriteInput): Promise<TechRadarSummary>;
  updateRadar(id: string, input: RadarWriteInput): Promise<TechRadarSummary>;
  deleteRadar(id: string): Promise<void>;
}

/**
 * Loads radars from the tech-radar backend, falling back to the upstream
 * /data alias when the multi-radar routes are not installed.
 *
 * @public
 */
export class TechRadarManagementClient implements TechRadarManagementApi {
  private readonly discoveryApi: DiscoveryApi;
  private readonly fetchApi: FetchApi;

  constructor(options: { discoveryApi: DiscoveryApi; fetchApi: FetchApi }) {
    this.discoveryApi = options.discoveryApi;
    this.fetchApi = options.fetchApi;
  }

  private async baseUrl(): Promise<string> {
    return `${await this.discoveryApi.getBaseUrl('tech-radar')}/v1/radars`;
  }

  private async request(path: string, init?: RequestInit): Promise<Response> {
    const url = `${await this.baseUrl()}${path}`;
    const response = await this.fetchApi.fetch(url, init);
    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }
    return response;
  }

  async listRadars(): Promise<TechRadarSummary[]> {
    const response = await this.request('');
    return response.json();
  }

  async getRadar(id: string): Promise<TechRadar> {
    const response = await this.request(`/${encodeURIComponent(id)}`);
    return response.json();
  }

  async getRadarDefinition(id: string): Promise<RadarWriteInput> {
    const response = await this.request(
      `/${encodeURIComponent(id)}/definition`,
    );
    return response.json();
  }

  async createRadar(input: RadarWriteInput): Promise<TechRadarSummary> {
    const response = await this.request('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return response.json();
  }

  async updateRadar(
    id: string,
    input: RadarWriteInput,
  ): Promise<TechRadarSummary> {
    const response = await this.request(`/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return response.json();
  }

  async deleteRadar(id: string): Promise<void> {
    await this.request(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
}
