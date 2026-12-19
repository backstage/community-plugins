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
  proxmox?: {
    inventory?: {
      /**
       * How long what was read from Proxmox for the inventory is kept and
       * shared between everybody who asks, in seconds. Defaults to 10; `0`
       * reads from Proxmox on every request.
       */
      cacheSeconds?: number;
    };
    /**
     * Tells the owners of Proxmox guests about their guests, through
     * Backstage notifications. Nothing is sent unless it is asked for here.
     * Who owns a guest is what the catalog says about the entities that
     * refer to it.
     */
    notifications?: {
      /**
       * Tells owners which of their guests have no recent backup, as often
       * as the schedule says. Every run renews one notification per owner.
       */
      staleBackups?: {
        schedule: SchedulerServiceTaskScheduleDefinitionConfig;
      };
      /**
       * Tells owners when the `proxmox:drain-node` action is about to move
       * their guests to another node. Defaults to `false`.
       */
      drains?: boolean;
      /**
       * Entity reference of who is told about guests that nobody owns, for
       * example `group:default/platform`. Left out, nobody is.
       */
      fallbackOwner?: string;
    };
  };
}
