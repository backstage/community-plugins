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

export interface Config {
  /** Configuration for the Tech Radar backend plugin */
  techRadar?: {
    /**
     * Legacy single-radar source URL. When set, it is loaded as an implicit
     * config-defined radar named "default".
     */
    url?: string;
    /**
     * Radars to serve. Each radar has an id, a title and a source.
     */
    radars?: Array<{
      /**
       * Unique id of the radar, used in URLs. Lowercase letters, digits and
       * dashes.
       */
      id: string;
      /**
       * Display title of the radar.
       */
      title: string;
      /**
       * Optional description shown on the radar index page.
       */
      description?: string;
      source:
        | {
            type: 'url';
            /**
             * HTTP(S) URL of a radar JSON document. Read through the backend
             * UrlReader, using configured integrations.
             */
            url: string;
          }
        | {
            type: 'inline';
            /**
             * Radar data defined directly in configuration. Accepts the
             * community plugin JSON schema, the normalized radar document or
             * another supported radar manifest format.
             */
            radar: Record<string, unknown>;
          }
        | {
            type: 'techdocs';
            /**
             * Reference of an entity whose TechDocs site holds the radar data.
             */
            entityRef: string;
            /**
             * Path of the radar document, relative to the entity's TechDocs
             * root.
             */
            path: string;
          }
        | {
            type: 'catalog';
            /**
             * Reference of an entity that points at its radar data through the
             * "backstage.io/tech-radar" annotation.
             */
            entityRef: string;
          };
    }>;
    /**
     * Cache lifetime in whole seconds, from 0 to 86400. Defaults to 3600.
     * Set to 0 to disable caching.
     */
    cacheTtl?: {
      seconds?: number;
    };
  };
}
