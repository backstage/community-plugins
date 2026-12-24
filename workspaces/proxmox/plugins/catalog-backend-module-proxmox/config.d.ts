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

import { SchedulerServiceTaskScheduleDefinitionConfig } from '@backstage/backend-plugin-api';

export interface Config {
  catalog?: {
    providers?: {
      /**
       * Ingests the inventory of the configured Proxmox connections into the
       * catalog. Every entity type is ingested only when it is set to `true`.
       */
      proxmox?: {
        /** Ingest one entity per Proxmox connection. Defaults to `false`. */
        instances?: boolean;
        /** Ingest the nodes of every instance. Defaults to `false`. */
        nodes?: boolean;
        /**
         * Ingest the virtual machines of every instance: `true` for all of
         * them, or a list of tags to ingest only the virtual machines that
         * carry at least one of these tags. Defaults to `false`.
         */
        vms?: boolean | string[];
        /**
         * Ingest the containers of every instance: `true` for all of them, or
         * a list of tags to ingest only the containers that carry at least one
         * of these tags. Defaults to `false`.
         */
        containers?: boolean | string[];
        /**
         * Owner of the ingested entities, for example
         * `group:default/infrastructure`. Defaults to `unknown`.
         */
        owner?: string;
        /**
         * Takes the owner of a virtual machine or container from Proxmox,
         * before the configured `owner`: from a tag, then from the
         * description, then from the pool.
         */
        ownership?: {
          /**
           * A tag that starts with this prefix names the owning group: with
           * `owner-`, the tag `owner-team-a` means `group:default/team-a`.
           */
          tagPrefix?: string;
          /**
           * Read "owned by <entity reference>" or "Owner: <entity
           * reference>" from the description of a guest. Costs one request
           * per ingested guest and refresh. Defaults to `false`.
           */
          description?: boolean;
          /**
           * Owners by resource pool, for example
           * `pool-dev: group:default/dev-team`.
           */
          pools?: { [pool: string]: string };
        };
        /** How often the inventory is read. Defaults to every 30 minutes. */
        schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
      };
    };
  };
}
