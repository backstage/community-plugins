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
 * Allows a user to view the Proxmox inventory: every instance, node, virtual
 * machine and container of all configured Proxmox connections, with their
 * complete configuration, whether or not the catalog knows them.
 *
 * It does not apply to the Proxmox details of a catalog entity, which are
 * available to everyone who may read the entity.
 *
 * @public
 */
export const proxmoxInventoryReadPermission = createPermission({
  name: 'proxmox.inventory.read',
  attributes: { action: 'read' },
});

/**
 * Allows a user to start, shut down, reboot and stop virtual machines and
 * containers from the Proxmox views. The user additionally has to be able to
 * see the guest: through a catalog entity that refers to it, or through the
 * inventory.
 *
 * @public
 */
export const proxmoxGuestPowerPermission = createPermission({
  name: 'proxmox.guest.power',
  attributes: { action: 'update' },
});

/**
 * All permissions of the Proxmox plugins.
 *
 * @public
 */
export const proxmoxPermissions = [
  proxmoxInventoryReadPermission,
  proxmoxGuestPowerPermission,
];
