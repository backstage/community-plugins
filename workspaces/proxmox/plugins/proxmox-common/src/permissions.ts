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
 * Allows a user to view the Proxmox inventory: every instance, node, storage,
 * pool, virtual machine and container of all configured Proxmox connections,
 * with their complete configuration, whether or not the catalog knows them,
 * and to address any of them without a catalog entity. A conditional
 * decision limits the inventory to the resources that match.
 *
 * It does not apply to the Proxmox resource of a catalog entity, which
 * {@link proxmoxEntityReadPermission} is for.
 *
 * @public
 */
export const proxmoxInventoryReadPermission = createPermission({
  name: 'proxmox.inventory.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to see the Proxmox resource that a catalog entity refers to:
 * its status and configuration, on the card and the tab of the entity. The
 * user additionally has to be able to read the entity. A conditional decision
 * limits it to the entities whose resource matches; a group of guests has to
 * match with every member.
 *
 * @public
 */
export const proxmoxEntityReadPermission = createPermission({
  name: 'proxmox.entity.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read the usage history of an instance, node, virtual
 * machine or container: the figures of the graphs. On top of what reaching
 * the resource needs.
 *
 * @public
 */
export const proxmoxUsageReadPermission = createPermission({
  name: 'proxmox.usage.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read what the guest itself reports: its IP addresses,
 * host name and operating system, and whoever invokes it to run the action
 * that waits for the addresses of a guest. On top of what reaching the guest
 * needs.
 *
 * @public
 */
export const proxmoxGuestInfoReadPermission = createPermission({
  name: 'proxmox.guest.info.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read the snapshots and backups of a virtual machine or
 * container. On top of what reaching the guest needs.
 *
 * @public
 */
export const proxmoxGuestProtectionReadPermission = createPermission({
  name: 'proxmox.guest.protection.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read the health of a Proxmox instance: quorum, storage,
 * replication, Ceph and certificates, and whoever invokes it to run the
 * action that reads it. On top of what reaching the instance needs.
 *
 * @public
 */
export const proxmoxHealthReadPermission = createPermission({
  name: 'proxmox.health.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read the task history of a node, virtual machine or
 * container, and whoever invokes it to run the action that waits for tasks.
 * On top of what reaching the resource needs.
 *
 * @public
 */
export const proxmoxTaskReadPermission = createPermission({
  name: 'proxmox.task.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read the reports: where Proxmox and the catalog have
 * drifted apart, and which guests waste resources or lack backups. On top of
 * {@link proxmoxInventoryReadPermission}; a conditional decision limits the
 * reports to the resources that match.
 *
 * @public
 */
export const proxmoxReportReadPermission = createPermission({
  name: 'proxmox.report.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read the capacity: what is promised to guests on each
 * node, and when the storages run full. On top of
 * {@link proxmoxInventoryReadPermission}; a conditional decision limits it
 * to the resources that match.
 *
 * @public
 */
export const proxmoxCapacityReadPermission = createPermission({
  name: 'proxmox.capacity.read',
  attributes: { action: 'read' },
  resourceType: PROXMOX_RESOURCE_TYPE,
});

/**
 * Allows a user to read what is pending on the nodes: updates, reboots and
 * subscriptions. On top of {@link proxmoxInventoryReadPermission}; a
 * conditional decision limits it to the nodes that match.
 *
 * @public
 */
export const proxmoxMaintenanceReadPermission = createPermission({
  name: 'proxmox.maintenance.read',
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
  proxmoxEntityReadPermission,
  proxmoxUsageReadPermission,
  proxmoxGuestInfoReadPermission,
  proxmoxGuestProtectionReadPermission,
  proxmoxHealthReadPermission,
  proxmoxTaskReadPermission,
  proxmoxReportReadPermission,
  proxmoxCapacityReadPermission,
  proxmoxMaintenanceReadPermission,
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

/**
 * What the policy says about one Proxmox permission for the caller, before
 * any resource is named: `limited` when the decision depends on the
 * resource.
 *
 * @public
 */
export type ProxmoxAccessLevel = 'allowed' | 'limited' | 'denied';

/**
 * What the caller may do with the Proxmox plugins: every permission of
 * {@link proxmoxPermissions} by name. A view asks for it once, to leave out
 * what would be refused.
 *
 * @public
 */
export type ProxmoxAccess = {
  permissions: Record<string, ProxmoxAccessLevel>;
};
