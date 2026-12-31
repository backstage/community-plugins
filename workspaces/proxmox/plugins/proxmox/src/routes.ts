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

import { createRouteRef } from '@backstage/frontend-plugin-api';

/** The Proxmox page with the inventory of all connections. */
export const rootRouteRef = createRouteRef();

/** Where the page is when its route cannot be resolved. */
export const DEFAULT_ROOT_PATH = '/proxmox';

/** The views of the Proxmox page, each with a path of its own. */
export const INVENTORY_VIEWS = [
  'overview',
  'guests',
  'nodes',
  'storages',
  'instances',
  'capacity',
  'maintenance',
  'reports',
] as const;
export type InventoryView = (typeof INVENTORY_VIEWS)[number];

/** The paths of the pages below the Proxmox page. */
export function inventoryPaths(root: string) {
  const base = root.replace(/\/+$/, '');
  const instance = (host: string) =>
    `${base}/instances/${encodeURIComponent(host)}`;
  return {
    view: (view: InventoryView, search: string = '') =>
      `${base}/${view}${search}`,
    instance,
    node: (host: string, node: string) =>
      `${instance(host)}/nodes/${encodeURIComponent(node)}`,
    guest: (host: string, vmid: number) => `${instance(host)}/guests/${vmid}`,
  };
}

export type InventoryPaths = ReturnType<typeof inventoryPaths>;
