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

import {
  PROXMOX_RESOURCE_TYPE,
  ProxmoxResourceKind,
} from '@backstage-community/plugin-proxmox-common';
import { createPermissionResourceRef } from '@backstage/plugin-permission-node';

/**
 * A Proxmox instance, node, storage, resource pool, virtual machine or
 * container, as far as the permission rules are concerned.
 *
 * @public
 */
export type ProxmoxPermissionResource = {
  kind: ProxmoxResourceKind;
  /** Host and port of the instance, for example `pve.example.com:8006`. */
  instance: string;
  /** The node of a node, or the node a guest currently runs on. */
  node?: string;
  /** The id of a guest. */
  vmid?: number;
  /** The name of a storage. */
  storage?: string;
  /** The resource pool of a guest, or the id of a pool itself. */
  pool?: string;
  /** The tags of a guest; empty for everything else. */
  tags: string[];
};

/**
 * What a rule turns into for a list of resources: there is no data store to
 * query, so the resources are filtered after they were read.
 *
 * @public
 */
export type ProxmoxResourceFilter = (
  resource: ProxmoxPermissionResource,
) => boolean;

/**
 * The resource type of the Proxmox permissions.
 *
 * @public
 */
export const proxmoxPermissionResourceRef = createPermissionResourceRef<
  ProxmoxPermissionResource,
  ProxmoxResourceFilter
>().with({
  pluginId: 'proxmox',
  resourceType: PROXMOX_RESOURCE_TYPE,
});
