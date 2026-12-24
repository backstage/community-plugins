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

import {
  AppsV1Api,
  CoreV1Api,
  CustomObjectsApi,
  KubeConfig,
} from '@kubernetes/client-node';
import {
  AGENTGATEWAY_API_GROUP,
  AGENTGATEWAY_API_VERSION,
  AgentgatewayBackendResource,
  AgentgatewayPolicyResource,
  DeploymentResource,
  GATEWAY_API_GROUP,
  GATEWAY_API_VERSION,
  GatewayResource,
  HTTPRouteResource,
  KubernetesObject,
  MCP_APP_PROTOCOLS,
  ServiceResource,
} from '@backstage-community/plugin-agentgateway-common';
import { ClusterConfig } from '../config';

/** Raw resources read from one cluster. */
export interface ClusterState {
  gatewayClasses: KubernetesObject<{ controllerName: string }>[];
  gateways: GatewayResource[];
  httpRoutes: HTTPRouteResource[];
  backends: AgentgatewayBackendResource[];
  policies: AgentgatewayPolicyResource[];
  /** Only Services exposing a port with an MCP appProtocol (see MCP_APP_PROTOCOLS). */
  mcpServices: ServiceResource[];
  /**
   * Proxy Deployments created by agentgateway for Gateways. Undefined when
   * they could not be read (e.g. missing RBAC), so health falls back to the
   * Gateway status.
   */
  proxyDeployments?: DeploymentResource[];
  /**
   * Namespaces, read only when an MCP selector target selects Services by
   * namespace labels. Undefined when not needed or not readable.
   */
  namespaces?: KubernetesObject[];
}

/** Reads agentgateway state from a cluster. Implementations must be read-only. */
export interface KubernetesFetcher {
  fetch(cluster: ClusterConfig): Promise<ClusterState>;
}

interface CustomResource {
  group: string;
  version: string;
  plural: string;
  namespaced: boolean;
}

const RESOURCES = {
  gatewayClasses: {
    group: GATEWAY_API_GROUP,
    version: GATEWAY_API_VERSION,
    plural: 'gatewayclasses',
    namespaced: false,
  },
  gateways: {
    group: GATEWAY_API_GROUP,
    version: GATEWAY_API_VERSION,
    plural: 'gateways',
    namespaced: true,
  },
  httpRoutes: {
    group: GATEWAY_API_GROUP,
    version: GATEWAY_API_VERSION,
    plural: 'httproutes',
    namespaced: true,
  },
  backends: {
    group: AGENTGATEWAY_API_GROUP,
    version: AGENTGATEWAY_API_VERSION,
    plural: 'agentgatewaybackends',
    namespaced: true,
  },
  policies: {
    group: AGENTGATEWAY_API_GROUP,
    version: AGENTGATEWAY_API_VERSION,
    plural: 'agentgatewaypolicies',
    namespaced: true,
  },
} satisfies Record<string, CustomResource>;

export function createKubeConfig(cluster: ClusterConfig): KubeConfig {
  const kc = new KubeConfig();
  switch (cluster.authProvider) {
    case 'inCluster':
      kc.loadFromCluster();
      break;
    case 'kubeconfig':
      kc.loadFromDefault();
      if (cluster.context) {
        kc.setCurrentContext(cluster.context);
      }
      break;
    case 'serviceAccount':
    default:
      kc.loadFromOptions({
        clusters: [
          {
            name: cluster.name,
            server: cluster.url!,
            caData: cluster.caData,
            skipTLSVerify: cluster.skipTLSVerify,
          },
        ],
        users: [{ name: 'backstage', token: cluster.serviceAccountToken }],
        contexts: [
          { name: cluster.name, cluster: cluster.name, user: 'backstage' },
        ],
        currentContext: cluster.name,
      });
  }
  return kc;
}

/**
 * Describes a failed read. The client puts the whole response into its error
 * messages, including headers, so `summary` leaves that out for users.
 * `detail` adds the reason that Kubernetes gave, and is meant for the log.
 */
export function describeKubernetesError(error: unknown): {
  summary: string;
  detail: string;
} {
  const { code, body } = (error ?? {}) as { code?: unknown; body?: unknown };
  if (typeof code !== 'number') {
    const message = error instanceof Error ? error.message : String(error);
    return { summary: message, detail: message };
  }
  let status: { reason?: string; message?: string } | undefined;
  try {
    status = typeof body === 'string' ? JSON.parse(body) : (body as {});
  } catch {
    // Not a Kubernetes status, for example an error page of a proxy.
  }
  const summary = `Kubernetes API returned HTTP ${code}${
    status?.reason ? ` (${status.reason})` : ''
  }`;
  return {
    summary,
    detail: status?.message ? `${summary}: ${status.message}` : summary,
  };
}

/** Fetches state with `@kubernetes/client-node`, using only list calls. */
export class DefaultKubernetesFetcher implements KubernetesFetcher {
  private readonly configs = new Map<string, KubeConfig>();

  async fetch(cluster: ClusterConfig): Promise<ClusterState> {
    const kc = this.kubeConfig(cluster);
    const custom = kc.makeApiClient(CustomObjectsApi);
    const core = kc.makeApiClient(CoreV1Api);
    const apps = kc.makeApiClient(AppsV1Api);
    const namespaces = cluster.namespaces;

    const list = async <T>(r: CustomResource): Promise<T[]> => {
      if (!r.namespaced || !namespaces?.length) {
        const res = await custom.listClusterCustomObject({
          group: r.group,
          version: r.version,
          plural: r.plural,
        });
        return (res as { items?: T[] }).items ?? [];
      }
      const pages = await Promise.all(
        namespaces.map(namespace =>
          custom.listNamespacedCustomObject({
            group: r.group,
            version: r.version,
            plural: r.plural,
            namespace,
          }),
        ),
      );
      return pages.flatMap(p => (p as { items?: T[] }).items ?? []);
    };

    const listServices = async (): Promise<ServiceResource[]> => {
      const pages = namespaces?.length
        ? await Promise.all(
            namespaces.map(namespace =>
              core.listNamespacedService({ namespace }),
            ),
          )
        : [await core.listServiceForAllNamespaces()];
      return pages
        .flatMap(p => p.items as unknown as ServiceResource[])
        .filter(s =>
          s.spec?.ports?.some(
            p => !!p.appProtocol && p.appProtocol in MCP_APP_PROTOCOLS,
          ),
        );
    };

    const [gatewayClasses, gateways, httpRoutes, backends, policies] =
      await Promise.all([
        list<ClusterState['gatewayClasses'][number]>(RESOURCES.gatewayClasses),
        list<GatewayResource>(RESOURCES.gateways),
        list<HTTPRouteResource>(RESOURCES.httpRoutes),
        list<AgentgatewayBackendResource>(RESOURCES.backends),
        list<AgentgatewayPolicyResource>(RESOURCES.policies),
      ]);
    const managedBy = {
      labelSelector: 'app.kubernetes.io/managed-by=agentgateway',
    };
    const needsNamespaces = backends.some(b =>
      b.spec?.mcp?.targets?.some(t => t.selector?.namespaces),
    );
    const [mcpServices, proxyDeployments, namespaceList] = await Promise.all([
      listServices(),
      // Optional reads: a failure only removes the extra detail.
      (namespaces?.length
        ? Promise.all(
            namespaces.map(namespace =>
              apps.listNamespacedDeployment({ namespace, ...managedBy }),
            ),
          )
        : apps.listDeploymentForAllNamespaces(managedBy).then(p => [p])
      )
        .then(pages =>
          pages.flatMap(p => p.items as unknown as DeploymentResource[]),
        )
        .catch(() => undefined),
      needsNamespaces
        ? core
            .listNamespace()
            .then(p => p.items as unknown as KubernetesObject[])
            .catch(() => undefined)
        : Promise.resolve(undefined),
    ]);

    return {
      gatewayClasses,
      gateways,
      httpRoutes,
      backends,
      policies,
      mcpServices,
      proxyDeployments,
      namespaces: namespaceList,
    };
  }

  private kubeConfig(cluster: ClusterConfig): KubeConfig {
    let kc = this.configs.get(cluster.name);
    if (!kc) {
      kc = createKubeConfig(cluster);
      this.configs.set(cluster.name, kc);
    }
    return kc;
  }
}
