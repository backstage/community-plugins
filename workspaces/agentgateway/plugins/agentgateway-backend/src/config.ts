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

import { Config } from '@backstage/config';
import { InputError } from '@backstage/errors';

export type ClusterAuthProvider = 'serviceAccount' | 'inCluster' | 'kubeconfig';

export interface ClusterConfig {
  name: string;
  authProvider: ClusterAuthProvider;
  url?: string;
  serviceAccountToken?: string;
  caData?: string;
  skipTLSVerify: boolean;
  context?: string;
  namespaces?: string[];
}

export interface AgentgatewayConfig {
  clusters: ClusterConfig[];
  cacheTtlMs: number;
}

const AUTH_PROVIDERS: ClusterAuthProvider[] = [
  'serviceAccount',
  'inCluster',
  'kubeconfig',
];

export function readAgentgatewayConfig(config: Config): AgentgatewayConfig {
  const root = config.getOptionalConfig('agentgateway');
  const clusters = (root?.getOptionalConfigArray('clusters') ?? []).map(c => {
    const name = c.getString('name');
    if (!/^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/.test(name)) {
      throw new InputError(
        `agentgateway.clusters: invalid cluster name "${name}", use lowercase letters, digits and dashes`,
      );
    }
    const url = c.getOptionalString('url');
    const authProvider = (c.getOptionalString('authProvider') ??
      (url ? 'serviceAccount' : 'kubeconfig')) as ClusterAuthProvider;
    if (!AUTH_PROVIDERS.includes(authProvider)) {
      throw new InputError(
        `agentgateway.clusters[${name}]: unknown authProvider "${authProvider}"`,
      );
    }
    if (authProvider === 'serviceAccount' && !url) {
      throw new InputError(
        `agentgateway.clusters[${name}]: url is required for the serviceAccount auth provider`,
      );
    }
    return {
      name,
      authProvider,
      url,
      serviceAccountToken: c.getOptionalString('serviceAccountToken'),
      caData: c.getOptionalString('caData'),
      skipTLSVerify: c.getOptionalBoolean('skipTLSVerify') ?? false,
      context: c.getOptionalString('context'),
      namespaces: c.getOptionalStringArray('namespaces'),
    };
  });

  const names = new Set<string>();
  for (const c of clusters) {
    if (names.has(c.name)) {
      throw new InputError(`agentgateway.clusters: duplicate name "${c.name}"`);
    }
    names.add(c.name);
  }

  return {
    clusters,
    cacheTtlMs: (root?.getOptionalNumber('cacheTtlSeconds') ?? 30) * 1000,
  };
}
