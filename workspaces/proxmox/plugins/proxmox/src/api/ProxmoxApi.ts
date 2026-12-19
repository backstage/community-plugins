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

import { createApiRef } from '@backstage/frontend-plugin-api';
import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';

/**
 * Reads Proxmox details from the Proxmox backend plugin.
 *
 * @public
 */
export interface ProxmoxApi {
  /**
   * Reads the live details of the Proxmox object the given entity refers to
   * through its `proxmox.com/` annotations.
   *
   * @param entityRef - an entity reference such as `component:default/shop`
   */
  getEntityDetails(entityRef: string): Promise<ProxmoxEntityDetails>;
}

/**
 * The API the Proxmox views read their data from.
 *
 * @public
 */
export const proxmoxApiRef = createApiRef<ProxmoxApi>().with({
  id: 'plugin.proxmox.service',
  pluginId: 'proxmox',
});
