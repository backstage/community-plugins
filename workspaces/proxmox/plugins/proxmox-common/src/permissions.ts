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

import { createPermission } from '@backstage/plugin-permission-common';

/**
 * The resource type of the Proxmox permissions: an instance, node, storage,
 * virtual machine or container. A permission policy may answer a request for
 * a permission of this type with conditions, built from the rules that
 * `@backstage-community/plugin-proxmox-node` exports.
 *
 * @public
 */
export const PROXMOX_RESOURCE_TYPE = 'proxmox-resource';

/**
 * Allows a user to view the Proxmox inventory: every instance, node, virtual
 * machine and container of all configured Proxmox connections, with their
 * complete configuration, whether or not the catalog knows them. A
 * conditional decision limits the inventory to the resources that match.
 *
 * It does not apply to the Proxmox details of a catalog entity, which are
 * available to everyone who may read the entity.
 *
 * @public
 */
export const proxmoxInventoryReadPermission = createPermission({
  name: 'proxmox.inventory.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to start, shut down, reboot and stop virtual machines and
 * containers from the Proxmox views. The user additionally has to be able to
 * see the guest: through a catalog entity that refers to it, or through the
 * inventory. A conditional decision limits it to the guests that match.
 *
 * @public
 */
export const proxmoxGuestPowerPermission = createPermission({
  name: 'proxmox.guest.power',
  attributes: { action: 'update' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows whoever invokes them to run the actions that create or clone a
 * virtual machine or container. A conditional decision is decided for the
 * node the guest is created on.
 *
 * @public
 */
export const proxmoxGuestCreatePermission = createPermission({
  name: 'proxmox.guest.create',
  attributes: { action: 'create' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows whoever invokes them to run the actions that change the
 * configuration of a virtual machine or container. A conditional decision
 * limits it to the guests that match.
 *
 * @public
 */
export const proxmoxGuestUpdatePermission = createPermission({
  name: 'proxmox.guest.update',
  attributes: { action: 'update' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows whoever invokes them to run the actions that delete a virtual
 * machine or container. A conditional decision limits it to the guests that
 * match.
 *
 * @public
 */
export const proxmoxGuestDeletePermission = createPermission({
  name: 'proxmox.guest.delete',
  attributes: { action: 'delete' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows whoever invokes them to run the actions that migrate a virtual
 * machine or container to another node, and the action that empties a node.
 * A conditional decision is decided for the guest, and for emptying a node
 * for that node.
 *
 * @public
 */
export const proxmoxGuestMigratePermission = createPermission({
  name: 'proxmox.guest.migrate',
  attributes: { action: 'update' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows whoever invokes them to run the actions that create, change and
 * delete resource pools. A conditional decision is decided for the
 * instance.
 *
 * @public
 */
export const proxmoxPoolManagePermission = createPermission({
  name: 'proxmox.pool.manage',
  attributes: { action: 'update' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * All permissions of the Proxmox plugins.
 *
 * @public
 */
export const proxmoxPermissions = [
  proxmoxInventoryReadPermission,
  proxmoxGuestPowerPermission,
  proxmoxGuestCreatePermission,
  proxmoxGuestUpdatePermission,
  proxmoxGuestDeletePermission,
  proxmoxGuestMigratePermission,
  proxmoxPoolManagePermission,
];

/**
 * What a Proxmox permission can be decided for.
 *
 * @public
 */
export type ProxmoxResourceKind =
  | 'instance'
  | 'node'
  | 'storage'
  | 'guest'
  | 'pool';

/**
 * Names an instance, a node or a guest, for a permission check.
 *
 * @public
 */
export type ProxmoxResourceRef =
  | { kind: 'instance'; instance: string }
  | { kind: 'node'; instance: string; node: string }
  | { kind: 'guest'; instance: string; vmid: number };

/**
 * The resource reference to ask the permission framework about an instance
 * (`instance:pve.example.com:8006`), a node
 * (`node:pve.example.com:8006/pve1`) or a guest
 * (`guest:pve.example.com:8006/101`).
 *
 * @param ref - `instance` is the host and port of the instance, as the
 * details and the inventory report it
 * @public
 */
export function stringifyProxmoxResourceRef(ref: ProxmoxResourceRef): string {
  switch (ref.kind) {
    case 'node':
      return `node:${ref.instance}/${ref.node}`;
    case 'guest':
      return `guest:${ref.instance}/${ref.vmid}`;
    default:
      return `instance:${ref.instance}`;
  }
}

/**
 * Reads a resource reference written by
 * {@link stringifyProxmoxResourceRef}.
 *
 * @returns nothing when the text is no such reference
 * @public
 */
export function parseProxmoxResourceRef(
  text: string,
): ProxmoxResourceRef | undefined {
  const colon = text.indexOf(':');
  const kind = text.slice(0, colon);
  const rest = text.slice(colon + 1);
  if (colon < 1 || !rest) {
    return undefined;
  }
  if (kind === 'instance') {
    return rest.includes('/') ? undefined : { kind, instance: rest };
  }
  const slash = rest.lastIndexOf('/');
  const instance = rest.slice(0, slash);
  const name = rest.slice(slash + 1);
  if (slash < 1 || !name || instance.includes('/')) {
    return undefined;
  }
  if (kind === 'node') {
    return { kind, instance, node: name };
  }
  if (kind === 'guest' && /^[1-9]\d*$/.test(name)) {
    return { kind, instance, vmid: Number(name) };
  }
  return undefined;
}
