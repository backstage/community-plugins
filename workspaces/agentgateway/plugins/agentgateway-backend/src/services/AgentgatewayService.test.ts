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

import { mockServices } from '@backstage/backend-test-utils';
import { AgentgatewayService } from './AgentgatewayService';
import { ClusterState, KubernetesFetcher } from './KubernetesFetcher';
import demo from '../__fixtures__/demo-cluster.json';

const state = demo as unknown as ClusterState;
const cluster = (name: string) => ({
  name,
  authProvider: 'kubeconfig' as const,
  skipTLSVerify: false,
});

describe('AgentgatewayService', () => {
  it('aggregates clusters, caches, and keeps the last snapshot on failure', async () => {
    let now = 0;
    const fetch = jest
      .fn<Promise<ClusterState>, Parameters<KubernetesFetcher['fetch']>>()
      .mockImplementation(async c => {
        if (c.name === 'broken') throw new Error('connection refused');
        return state;
      });
    const service = new AgentgatewayService(
      { clusters: [cluster('a'), cluster('broken')], cacheTtlMs: 1000 },
      { fetch },
      mockServices.logger.mock(),
      () => now,
    );

    const first = await service.getOverview();
    expect(first.clusters).toEqual([
      { name: 'a', reachable: true, lastSuccessAt: '1970-01-01T00:00:00.000Z' },
      { name: 'broken', reachable: false, error: 'connection refused' },
    ]);
    expect(first.backends).toHaveLength(4);
    expect(first.backends.every(b => b.ref.cluster === 'a')).toBe(true);

    // Served from cache within the TTL, concurrent calls share one fetch.
    await Promise.all([service.getOverview(), service.getOverview()]);
    expect(fetch).toHaveBeenCalledTimes(2);

    // After the TTL, a failing refresh keeps the previous data.
    now = 2000;
    fetch.mockRejectedValueOnce(new Error('timeout'));
    const stale = await service.getOverview();
    expect(stale.clusters[0]).toEqual({
      name: 'a',
      reachable: false,
      error: 'timeout',
      lastSuccessAt: '1970-01-01T00:00:00.000Z',
    });
    expect(stale.backends).toHaveLength(4);
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('keeps Kubernetes response details out of the API', async () => {
    const forbidden = (body: unknown) =>
      Object.assign(new Error('HTTP-Code: 403 Headers: {"audit-id":"1"}'), {
        code: 403,
        body,
        headers: { 'audit-id': '1' },
      });
    const status = {
      reason: 'Forbidden',
      message: 'User "system:serviceaccount:x:y" cannot list gateways',
    };
    const logger = mockServices.logger.mock();
    const fetch = jest
      .fn()
      .mockRejectedValueOnce(forbidden(JSON.stringify(status)))
      .mockRejectedValueOnce(forbidden(status))
      .mockRejectedValueOnce(forbidden('<html>'));
    const service = new AgentgatewayService(
      { clusters: [cluster('a'), cluster('b'), cluster('c')], cacheTtlMs: 0 },
      { fetch },
      logger,
    );

    const { clusters } = await service.getOverview();
    expect(clusters.map(c => c.error)).toEqual([
      'Kubernetes API returned HTTP 403 (Forbidden)',
      'Kubernetes API returned HTTP 403 (Forbidden)',
      'Kubernetes API returned HTTP 403',
    ]);
    expect(logger.warn).toHaveBeenCalledWith(
      `Failed to read agentgateway resources from cluster a: Kubernetes API returned HTTP 403 (Forbidden): ${status.message}`,
    );
  });
});
