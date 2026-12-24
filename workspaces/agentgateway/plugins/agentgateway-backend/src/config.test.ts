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

import { ConfigReader } from '@backstage/config';
import { readAgentgatewayConfig } from './config';

const read = (agentgateway: unknown) =>
  readAgentgatewayConfig(new ConfigReader({ agentgateway } as any));

describe('readAgentgatewayConfig', () => {
  it('applies defaults and validates clusters', () => {
    expect(readAgentgatewayConfig(new ConfigReader({}))).toEqual({
      clusters: [],
      cacheTtlMs: 30000,
    });

    const config = read({
      cacheTtlSeconds: 5,
      clusters: [
        { name: 'local' },
        {
          name: 'prod',
          url: 'https://k8s.example.com',
          serviceAccountToken: 'token',
          namespaces: ['ai'],
        },
        { name: 'in', authProvider: 'inCluster' },
      ],
    });
    expect(config.cacheTtlMs).toBe(5000);
    expect(config.clusters.map(c => [c.name, c.authProvider])).toEqual([
      ['local', 'kubeconfig'],
      ['prod', 'serviceAccount'],
      ['in', 'inCluster'],
    ]);
    expect(config.clusters[1].namespaces).toEqual(['ai']);

    expect(() => read({ clusters: [{ name: 'Bad_Name' }] })).toThrow(
      /invalid cluster name/,
    );
    expect(() =>
      read({ clusters: [{ name: 'a', authProvider: 'serviceAccount' }] }),
    ).toThrow(/url is required/);
    expect(() =>
      read({ clusters: [{ name: 'a', authProvider: 'magic' }] }),
    ).toThrow(/unknown authProvider/);
    expect(() => read({ clusters: [{ name: 'a' }, { name: 'a' }] })).toThrow(
      /duplicate name/,
    );
  });
});
