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
  /**
   * Locks for the `kubernetes:create-namespace` scaffolder action.
   * Defaults preserve the historical behavior of the action.
   */
  scaffolder?: {
    kubernetes?: {
      /**
       * When false, templates cannot pass a Kubernetes API URL and must use
       * a cluster reference.
       * @visibility backend
       */
      allowUrl?: boolean;
      /**
       * When false, templates cannot set `skipTLSVerify: true`.
       * @visibility backend
       */
      allowSkipTlsVerify?: boolean;
      /**
       * Hosts the resolved Kubernetes API URL is allowed to use.
       * `URL.host` includes a non-default port. An empty list is treated as unset.
       * @visibility backend
       */
      allowedHosts?: string[];
      /**
       * When false, templates cannot pass a bearer token. The action uses a
       * service-account cluster from `kubernetes.clusterLocatorMethods`.
       * @visibility backend
       */
      allowUserToken?: boolean;
    };
  };
}
