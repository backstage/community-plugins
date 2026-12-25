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

export interface Config {
  agentgateway?: {
    /**
     * Kubernetes clusters running agentgateway. The plugin only reads from them.
     */
    clusters: Array<{
      /** Unique cluster name, used in entity annotations and API paths. */
      name: string;
      /**
       * How to authenticate:
       * - `serviceAccount`: `url` + `serviceAccountToken` (+ optional `caData`).
       * - `inCluster`: the pod's own service account.
       * - `kubeconfig`: the local kubeconfig (for development).
       * Defaults to `serviceAccount` when `url` is set, otherwise `kubeconfig`.
       */
      authProvider?: 'serviceAccount' | 'inCluster' | 'kubeconfig';
      /** API server URL. Required for `serviceAccount`. */
      url?: string;
      /** @visibility secret */
      serviceAccountToken?: string;
      /** Base64-encoded CA bundle for the API server. @visibility secret */
      caData?: string;
      /** Skip TLS verification. Never use in production. */
      skipTLSVerify?: boolean;
      /** kubeconfig context to use with `kubeconfig`. Defaults to the current context. */
      context?: string;
      /** Only read these namespaces. Defaults to all namespaces. */
      namespaces?: string[];
    }>;
    /** How long to cache cluster state, in seconds. Defaults to 30. */
    cacheTtlSeconds?: number;
  };
}
