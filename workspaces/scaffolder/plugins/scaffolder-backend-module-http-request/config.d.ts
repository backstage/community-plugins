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
  scaffolder?: {
    /**
     * Locks for the `http:backstage:request` scaffolder action.
     * An empty list leaves that check off.
     */
    http?: {
      /**
       * When false, templates cannot select the caller's raw Backstage token.
       * The action still sends an on-behalf-of plugin token.
       * @visibility backend
       */
      allowUserToken?: boolean;
      /**
       * HTTP methods this action may send. An empty list allows every method
       * the action schema already accepts.
       * @visibility backend
       */
      allowedMethods?: string[];
      /**
       * `URL.host` values of the resolved Discovery URL this action may call.
       * A non-default port is part of the match. Case and a trailing dot on the
       * hostname are ignored. An empty list allows every host.
       * This is the Backstage discovery host, not a proxy upstream.
       * @visibility backend
       */
      allowedHosts?: string[];
      /**
       * Plugin ids (the first path segment) this action may call.
       * An empty list allows every plugin.
       * @visibility backend
       */
      allowedPlugins?: string[];
      /**
       * Path prefixes after the plugin id. `snyk` matches `snyk` and
       * `snyk/org/acme` on a `proxy` path. An empty list allows every path.
       * @visibility backend
       */
      allowedPaths?: string[];
    };
  };
}
