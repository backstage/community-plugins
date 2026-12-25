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

import { LoggerService } from '@backstage/backend-plugin-api';
import {
  AgentgatewayOverview,
  ClusterStatus,
} from '@backstage-community/plugin-agentgateway-common';
import { AgentgatewayConfig, ClusterConfig } from '../config';
import {
  describeKubernetesError,
  KubernetesFetcher,
} from './KubernetesFetcher';
import { buildSnapshot, ClusterSnapshot } from './mapper';

interface CacheEntry {
  snapshot: ClusterSnapshot;
  fetchedAt: number;
  /** Last successful read, if any since startup. */
  lastSuccessAt?: number;
  error?: string;
}

const EMPTY: ClusterSnapshot = { gateways: [], backends: [], policies: [] };

/**
 * Aggregates agentgateway state across clusters, with a per-cluster TTL cache.
 * When a cluster fails, the last good snapshot is kept and the cluster is
 * reported as unreachable.
 */
export class AgentgatewayService {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly inflight = new Map<string, Promise<CacheEntry>>();

  constructor(
    private readonly config: AgentgatewayConfig,
    private readonly fetcher: KubernetesFetcher,
    private readonly logger: LoggerService,
    private readonly now: () => number = Date.now,
  ) {}

  async getOverview(): Promise<AgentgatewayOverview> {
    const entries = await Promise.all(
      this.config.clusters.map(async c => ({
        cluster: c,
        entry: await this.load(c),
      })),
    );
    const clusters: ClusterStatus[] = entries.map(({ cluster, entry }) => ({
      name: cluster.name,
      reachable: !entry.error,
      ...(entry.error ? { error: entry.error } : {}),
      ...(entry.lastSuccessAt !== undefined
        ? { lastSuccessAt: new Date(entry.lastSuccessAt).toISOString() }
        : {}),
    }));
    return {
      clusters,
      gateways: entries.flatMap(e => e.entry.snapshot.gateways),
      backends: entries.flatMap(e => e.entry.snapshot.backends),
      policies: entries.flatMap(e => e.entry.snapshot.policies),
    };
  }

  private load(cluster: ClusterConfig): Promise<CacheEntry> {
    const cached = this.cache.get(cluster.name);
    if (cached && this.now() - cached.fetchedAt < this.config.cacheTtlMs) {
      return Promise.resolve(cached);
    }
    const pending = this.inflight.get(cluster.name);
    if (pending) {
      return pending;
    }
    const promise = this.refresh(cluster, cached).finally(() =>
      this.inflight.delete(cluster.name),
    );
    this.inflight.set(cluster.name, promise);
    return promise;
  }

  private async refresh(
    cluster: ClusterConfig,
    previous: CacheEntry | undefined,
  ): Promise<CacheEntry> {
    let entry: CacheEntry;
    try {
      const state = await this.fetcher.fetch(cluster);
      const now = this.now();
      entry = {
        snapshot: buildSnapshot(cluster.name, state),
        fetchedAt: now,
        lastSuccessAt: now,
      };
    } catch (e) {
      const { summary, detail } = describeKubernetesError(e);
      this.logger.warn(
        `Failed to read agentgateway resources from cluster ${cluster.name}: ${detail}`,
      );
      entry = {
        snapshot: previous?.snapshot ?? EMPTY,
        fetchedAt: this.now(),
        lastSuccessAt: previous?.lastSuccessAt,
        error: summary,
      };
    }
    this.cache.set(cluster.name, entry);
    return entry;
  }
}
