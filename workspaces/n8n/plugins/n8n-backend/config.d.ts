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
  n8n?: {
    /**
     * Base URL of the n8n instance.
     * @example https://your-n8n-instance.com
     * @visibility frontend
     */
    baseUrl: string;

    /**
     * API key for authenticating with the n8n API.
     * @visibility secret
     */
    apiKey: string;

    /**
     * Run the plugin in read-only mode. The backend does not register the
     * routes that activate or deactivate workflows, and the frontend hides the
     * matching controls. Defaults to false.
     * @visibility frontend
     */
    readOnly?: boolean;
  };
}
