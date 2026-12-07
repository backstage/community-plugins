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
import type { AuthService, LoggerService } from '@backstage/backend-plugin-api';
import { CatalogClient } from '@backstage/catalog-client';
import type { Entity } from '@backstage/catalog-model';
import { InputError } from '@backstage/errors';
import {
  createTemplateAction,
  type ActionContext,
} from '@backstage/plugin-scaffolder-node';
import {
  CoreV1Api,
  CoreV1ApiCreateNamespaceRequest,
  KubeConfig,
} from '@kubernetes/client-node';
import {
  DEFAULT_KUBERNETES_NAMESPACE_SETTINGS,
  type KubernetesNamespaceSettings,
  type ServiceAccountCluster,
} from '../config';
import { examples } from './createKubernetesNamespace.examples';

const KUBERNETES_API_URL_ANNOTATION = 'kubernetes.io/api-server';
const KUBERNETES_CLUSTER_TYPE = 'kubernetes-cluster';

export interface HttpErrorBody {
  kind: string;
  apiVersion: string;
  metadata: Object;
  status: string;
  message: string;
  reason: string;
  details: { name: string; kind: string };
  code: number;
}

type TemplateActionParameters = {
  namespace: string;
  clusterRef?: string;
  url?: string;
  token?: string;
  skipTLSVerify?: boolean;
  caData?: string;
  labels?: string;
};

/**
 * Optional dependencies for {@link createKubernetesNamespaceAction}.
 *
 * @public
 */
export type KubernetesNamespaceActionOptions = {
  auth?: AuthService;
  settings?: KubernetesNamespaceSettings;
};

const requireHttpsUrl = (url: string | undefined = ''): string => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch (error) {
    throw new InputError(`"${url}" is an invalid url`);
  }
  if (parsed.protocol !== 'https:') {
    throw new InputError('Kubernetes API URL must use https');
  }
  return url;
};

const getUrlFromClusterRef = async (
  ctx: ActionContext<TemplateActionParameters>,
  catalogClient: CatalogClient,
  auth: AuthService | undefined,
  clusterRef: string,
): Promise<string> => {
  if (!auth) {
    throw new InputError(
      'Catalog credentials are required to resolve a cluster reference',
    );
  }
  const isResource = clusterRef.startsWith('resource:');
  if (!isResource) {
    ctx.logger.warn(
      'Cluster reference in the wrong format, attempting to fix it',
    );
  }
  const credentials = await ctx.getInitiatorCredentials();
  const { token } = await auth.getPluginRequestToken({
    onBehalfOf: credentials,
    targetPluginId: 'catalog',
  });
  const catalogEntity: Entity | undefined = await catalogClient.getEntityByRef(
    isResource ? clusterRef : `resource:${clusterRef}`,
    { token },
  );
  if (!catalogEntity) {
    throw new Error('Resource not found');
  }
  if (catalogEntity.spec?.type !== KUBERNETES_CLUSTER_TYPE) {
    throw new InputError(`Resource is not of ${KUBERNETES_CLUSTER_TYPE} type`);
  }
  const apiUrl =
    catalogEntity.metadata?.annotations?.[KUBERNETES_API_URL_ANNOTATION];
  if (!apiUrl) {
    throw new Error(
      `Cluster resource is missing ${KUBERNETES_API_URL_ANNOTATION} annotation`,
    );
  }
  return requireHttpsUrl(apiUrl);
};

export const convertLabelsToObject = (
  labelsString: string | undefined,
  logger: LoggerService,
): { [key: string]: string } => {
  const result: { [key: string]: string } = {};

  if (!labelsString || labelsString.indexOf('=') === -1) {
    logger.warn(
      "Invalid label string. Label string must contain at least one label separated by '=' character.",
    );
    return result;
  }

  const labelsArray = labelsString.split(';');

  labelsArray.forEach(label => {
    const separatorIndex = label.indexOf('=');
    if (separatorIndex !== -1) {
      const key = label.slice(0, separatorIndex).trim();
      const value = label.slice(separatorIndex + 1).trim();
      if (key && value) {
        result[key] = value;
      }
    } else {
      logger.warn(
        `Invalid label: '${label}'. Label must contain at least one '=' character.`,
      );
    }
  });

  return result;
};

/**
 * @public
 */
export function createKubernetesNamespaceAction(
  catalogClient: CatalogClient,
  options?: KubernetesNamespaceActionOptions,
) {
  const auth = options?.auth;
  const settings = options?.settings ?? DEFAULT_KUBERNETES_NAMESPACE_SETTINGS;

  return createTemplateAction({
    id: 'kubernetes:create-namespace',
    description: 'Creates a kubernetes namespace',
    examples,
    schema: {
      input: {
        namespace: z =>
          z.string().describe('Name of the namespace to be created'),
        token: z =>
          z
            .string()
            .optional()
            .describe(
              'Bearer token to authenticate with. Required unless the operator disables user tokens.',
            ),
        clusterRef: z =>
          z
            .string()
            .optional()
            .describe('Cluster resource entity reference from the catalog'),
        url: z =>
          z
            .string()
            .optional()
            .describe(
              'https URL of the kubernetes API, will be used if clusterRef is not provided',
            ),
        skipTLSVerify: z =>
          z
            .boolean()
            .optional()
            .default(false)
            .describe(
              'Skip TLS certificate verification, not recommended to use in production environment, defaults to false',
            ),
        caData: z =>
          z
            .string()
            .optional()
            .describe('Certificate Authority base64 encoded certificate'),
        labels: z =>
          z
            .string()
            .optional()
            .describe('Labels that will be applied to the namespace.'),
      },
    },
    async handler(ctx) {
      const { namespace, clusterRef, url, labels } = ctx.input;

      if (clusterRef && url) {
        throw new InputError(
          "Cluster reference and url can't be specified at the same time",
        );
      }

      if (!clusterRef && !url) {
        throw new InputError(
          settings.allowUrl
            ? 'Cluster reference or url are required'
            : 'A cluster reference is required; passing a Kubernetes API URL is disabled',
        );
      }

      if (url && !settings.allowUrl) {
        throw new InputError(
          'Passing a Kubernetes API URL is disabled. Use a cluster reference instead',
        );
      }

      if (settings.configError) {
        throw new InputError(settings.configError);
      }

      const server = clusterRef
        ? await getUrlFromClusterRef(ctx, catalogClient, auth, clusterRef)
        : requireHttpsUrl(url);

      const serverHost = new URL(server).host;
      if (
        settings.allowedHosts &&
        !settings.allowedHosts.includes(serverHost)
      ) {
        throw new InputError(
          `Kubernetes API host ${serverHost} is not in scaffolder.kubernetes.allowedHosts`,
        );
      }

      const connection = resolveConnection(ctx.input, settings, serverHost);

      if (connection.skipTLSVerify) {
        ctx.logger.warn(
          `Skipping TLS certificate verification for Kubernetes API host ${serverHost}`,
        );
      }

      const kubeConfig = new KubeConfig();
      const name = 'backstage';
      kubeConfig.loadFromOptions({
        clusters: [
          {
            server,
            name,
            skipTLSVerify: connection.skipTLSVerify,
            caData: connection.caData,
            caFile: connection.caFile,
          },
        ],
        users: [{ name, token: connection.token }],
        contexts: [
          {
            name,
            user: name,
            cluster: name,
          },
        ],
        currentContext: name,
      });

      const namespaceLabels = convertLabelsToObject(labels, ctx.logger);

      const api = kubeConfig.makeApiClient(CoreV1Api);
      const k8sNamespace: CoreV1ApiCreateNamespaceRequest = {
        body: {
          metadata: {
            name: namespace,
            labels: namespaceLabels,
          },
        },
      };
      await api.createNamespace(k8sNamespace).catch((e: Error) => {
        // e.body should be string or blob binary
        if ('body' in e && typeof e.body === 'string') {
          let body: HttpErrorBody | undefined;
          try {
            body = JSON.parse(e.body);
          } catch (error) {
            /* eslint-disable-line no-empty */
          }
          if (body) {
            throw new Error(
              `Failed to create kubernetes namespace, API code: ${body.code} -- ${body.message}`,
            );
          }
        }

        throw new Error(`Failed to create kubernetes namespace, ${e.message}`);
      });
    },
  });
}

type ResolvedConnection = {
  token: string;
  skipTLSVerify: boolean;
  caData?: string;
  caFile?: string;
};

function resolveConnection(
  input: TemplateActionParameters,
  settings: KubernetesNamespaceSettings,
  serverHost: string,
): ResolvedConnection {
  if (!settings.allowUserToken) {
    if (input.token !== undefined) {
      throw new InputError(
        'Passing a Kubernetes bearer token is disabled. The operator token for this cluster is used instead',
      );
    }
    if (input.caData?.trim() || input.skipTLSVerify === true) {
      throw new InputError(
        'Template-provided caData/skipTLSVerify is disabled; the operator cluster configuration controls TLS',
      );
    }
    const cluster = settings.clusters.find(entry => entry.host === serverHost);
    if (!cluster) {
      throw new InputError(
        `No serviceAccount cluster is configured for Kubernetes API host ${serverHost}`,
      );
    }
    return connectionFromCluster(cluster);
  }

  if (!input.token) {
    throw new InputError('A Kubernetes bearer token is required');
  }
  if (input.skipTLSVerify && !settings.allowSkipTlsVerify) {
    throw new InputError(
      'Skipping TLS certificate verification is disabled by scaffolder.kubernetes.allowSkipTlsVerify',
    );
  }
  return {
    token: input.token,
    skipTLSVerify: input.skipTLSVerify || false,
    caData: input.caData,
  };
}

function connectionFromCluster(
  cluster: ServiceAccountCluster,
): ResolvedConnection {
  return {
    token: cluster.token,
    skipTLSVerify: cluster.skipTLSVerify,
    caData: cluster.caData,
    caFile: cluster.caFile,
  };
}
