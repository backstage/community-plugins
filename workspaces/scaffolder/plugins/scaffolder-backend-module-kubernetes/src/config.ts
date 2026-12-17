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
import type { Config } from '@backstage/config';

/**
 * A service-account cluster read from `kubernetes.clusterLocatorMethods`.
 *
 * @public
 */
export type ServiceAccountCluster = {
  host: string;
  token: string;
  caData?: string;
  caFile?: string;
  skipTLSVerify: boolean;
};

/**
 * Operator locks for `kubernetes:create-namespace`.
 *
 * @public
 */
export type KubernetesNamespaceSettings = {
  allowUrl: boolean;
  allowSkipTlsVerify: boolean;
  allowUserToken: boolean;
  allowedHosts?: string[];
  clusters: ServiceAccountCluster[];
  /**
   * Set when platform-token mode cannot run. Logged at startup and thrown
   * for each action call.
   */
  configError?: string;
  /**
   * Set when platform-token mode skips service-account clusters it cannot
   * use. Logged once at startup.
   */
  configWarning?: string;
};

export const DEFAULT_KUBERNETES_NAMESPACE_SETTINGS: KubernetesNamespaceSettings =
  {
    allowUrl: true,
    allowSkipTlsVerify: true,
    allowUserToken: true,
    clusters: [],
  };

const NO_SERVICE_ACCOUNT_CLUSTERS =
  'scaffolder.kubernetes.allowUserToken is false, but kubernetes.clusterLocatorMethods has no config clusters with authProvider serviceAccount and a serviceAccountToken';

/**
 * Reads scaffolder locks and service-account clusters.
 *
 * Cluster entries come from `kubernetes.clusterLocatorMethods` so operators
 * do not keep a second list. Only `type: config` entries that authenticate
 * with a service account token are used. Other locator types are ignored.
 * This function does not throw. A lock that cannot run sets `configError`.
 * Service-account entries that cannot be used set `configWarning` when
 * user tokens are disabled.
 */
export function readKubernetesNamespaceSettings(
  config: Config,
): KubernetesNamespaceSettings {
  const kubernetes = config.getOptionalConfig('scaffolder.kubernetes');
  const allowUrl = kubernetes?.getOptionalBoolean('allowUrl') ?? true;
  const allowSkipTlsVerify =
    kubernetes?.getOptionalBoolean('allowSkipTlsVerify') ?? true;
  const allowUserToken =
    kubernetes?.getOptionalBoolean('allowUserToken') ?? true;
  const configuredHosts = kubernetes?.getOptionalStringArray('allowedHosts');
  const allowedHosts =
    configuredHosts && configuredHosts.length > 0 ? configuredHosts : undefined;

  const clusters: ServiceAccountCluster[] = [];
  const ignored: IgnoredServiceAccountCluster[] = [];
  const seenHosts = new Set<string>();
  let duplicateHost: string | undefined;

  for (const method of config.getOptionalConfigArray(
    'kubernetes.clusterLocatorMethods',
  ) ?? []) {
    if (method.getOptionalString('type') !== 'config') {
      continue;
    }
    for (const entry of method.getOptionalConfigArray('clusters') ?? []) {
      const read = readServiceAccountCluster(entry);
      if (!read) {
        continue;
      }
      if ('ignored' in read) {
        ignored.push(read.ignored);
        continue;
      }
      const cluster = read.cluster;
      if (seenHosts.has(cluster.host)) {
        duplicateHost = cluster.host;
      }
      seenHosts.add(cluster.host);
      clusters.push(cluster);
    }
  }

  let configError: string | undefined;
  let configWarning: string | undefined;
  if (!allowUserToken) {
    if (ignored.length > 0) {
      const noun = ignored.length === 1 ? 'cluster' : 'clusters';
      const details = ignored
        .map(entry => `'${entry.name}' (${entry.reason})`)
        .join(', ');
      configWarning = `Ignoring ${ignored.length} serviceAccount ${noun} from kubernetes.clusterLocatorMethods: ${details}`;
    }
    if (duplicateHost) {
      configError = `More than one serviceAccount cluster is configured for host ${duplicateHost}`;
    } else if (clusters.length === 0) {
      configError = NO_SERVICE_ACCOUNT_CLUSTERS;
    } else if (
      !allowSkipTlsVerify &&
      clusters.some(cluster => cluster.skipTLSVerify)
    ) {
      configError =
        'scaffolder.kubernetes.allowSkipTlsVerify is false, but a configured serviceAccount cluster disables TLS verification';
    }
  }

  return {
    allowUrl,
    allowSkipTlsVerify,
    allowUserToken,
    allowedHosts,
    clusters,
    configError,
    configWarning,
  };
}

type IgnoredServiceAccountCluster = {
  name: string;
  reason: string;
};

type ServiceAccountClusterRead =
  | { cluster: ServiceAccountCluster }
  | { ignored: IgnoredServiceAccountCluster };

function readServiceAccountCluster(
  entry: Config,
): ServiceAccountClusterRead | undefined {
  if (entry.getOptionalString('authProvider') !== 'serviceAccount') {
    return undefined;
  }
  const name =
    entry.getOptionalString('name') ||
    entry.getOptionalString('url') ||
    'unnamed';
  const token = entry.getOptionalString('serviceAccountToken');
  const url = entry.getOptionalString('url');
  if (!token && !url) {
    return {
      ignored: { name, reason: 'missing serviceAccountToken and url' },
    };
  }
  if (!token) {
    return { ignored: { name, reason: 'missing serviceAccountToken' } };
  }
  if (!url) {
    return { ignored: { name, reason: 'missing url' } };
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ignored: { name, reason: 'invalid url' } };
  }
  if (parsed.protocol !== 'https:') {
    return { ignored: { name, reason: 'non-https url' } };
  }
  return {
    cluster: {
      host: parsed.host,
      token,
      caData: entry.getOptionalString('caData'),
      caFile: entry.getOptionalString('caFile'),
      skipTLSVerify: entry.getOptionalBoolean('skipTLSVerify') ?? false,
    },
  };
}
