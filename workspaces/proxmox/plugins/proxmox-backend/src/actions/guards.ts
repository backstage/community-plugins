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

import { PermissionsService } from '@backstage/backend-plugin-api';
import {
  AuthorizeResult,
  ResourcePermission,
} from '@backstage/plugin-permission-common';
import {
  createConditionAuthorizer,
  PermissionRuleset,
} from '@backstage/plugin-permission-node';
import {
  PROXMOX_RESOURCE_TYPE,
  proxmoxGuestCreatePermission,
  proxmoxGuestDeletePermission,
  proxmoxGuestInfoReadPermission,
  proxmoxGuestMigratePermission,
  proxmoxGuestPowerPermission,
  proxmoxGuestUpdatePermission,
  proxmoxInventoryReadPermission,
  proxmoxPoolManagePermission,
  proxmoxTaskReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxPermissionResource } from '@backstage-community/plugin-proxmox-node';
import {
  defaultPermissionRuleset,
  ProxmoxPermissionResources,
  ProxmoxResourceAddress,
} from '../service/ProxmoxPermissionResources';
import { notAllowed } from '../service/audit';
import { ProxmoxActionAuthorizer } from './helpers';

/** What guards an action, and what the action is about. */
export type ProxmoxActionGuard = {
  permission: ResourcePermission<typeof PROXMOX_RESOURCE_TYPE>;
  /**
   * What a conditional decision is decided for: the guest named by `vmid`,
   * the node named by `node`, or the instance of the connection.
   */
  about: 'guest' | 'node' | 'instance';
};

const guard = (
  permission: ProxmoxActionGuard['permission'],
  about: ProxmoxActionGuard['about'],
): ProxmoxActionGuard => ({ permission, about });

/**
 * The permission every action that changes Proxmox requires of whoever
 * invokes it, by the name of the action. An action that is not read-only
 * and not listed here does not pass the tests.
 */
export const PROXMOX_ACTION_GUARDS: Record<string, ProxmoxActionGuard> = {
  // What only reads is what the inventory shows, addressed without a
  // catalog entity.
  'list-nodes': guard(proxmoxInventoryReadPermission, 'instance'),
  'get-vm': guard(proxmoxInventoryReadPermission, 'guest'),
  'get-container': guard(proxmoxInventoryReadPermission, 'guest'),
  // The tasks of one action may have run on several nodes.
  'wait-for-tasks': guard(proxmoxTaskReadPermission, 'instance'),
  'wait-for-guest-addresses': guard(proxmoxGuestInfoReadPermission, 'guest'),

  // A guest that is about to be made is nothing yet: decided for its node.
  'create-vm': guard(proxmoxGuestCreatePermission, 'node'),
  'clone-vm': guard(proxmoxGuestCreatePermission, 'node'),
  'create-container': guard(proxmoxGuestCreatePermission, 'node'),

  'update-vm-config': guard(proxmoxGuestUpdatePermission, 'guest'),
  'update-container-config': guard(proxmoxGuestUpdatePermission, 'guest'),

  // The permission of the power API of the plugin.
  'set-vm-power-state': guard(proxmoxGuestPowerPermission, 'guest'),
  'set-container-power-state': guard(proxmoxGuestPowerPermission, 'guest'),

  'delete-vm': guard(proxmoxGuestDeletePermission, 'guest'),
  'delete-container': guard(proxmoxGuestDeletePermission, 'guest'),

  'migrate-vm': guard(proxmoxGuestMigratePermission, 'guest'),
  'migrate-container': guard(proxmoxGuestMigratePermission, 'guest'),
  'drain-node': guard(proxmoxGuestMigratePermission, 'node'),

  'create-pool': guard(proxmoxPoolManagePermission, 'instance'),
  'update-pool': guard(proxmoxPoolManagePermission, 'instance'),
  'delete-pool': guard(proxmoxPoolManagePermission, 'instance'),
};

/**
 * Makes the check that runs before an action: the caller needs the
 * permission of the action, and a decision with conditions has to match
 * what the action is about.
 */
export function createActionAuthorizer(options: {
  permissions: PermissionsService;
  resources: ProxmoxPermissionResources;
  /** The host and port of the instance a `connection` input names. */
  instanceOf: (connection?: string) => Promise<string>;
  /** The rules of the resource type, with those that modules added. */
  permissionRules?: PermissionRuleset<ProxmoxPermissionResource>;
}): ProxmoxActionAuthorizer {
  const matches = createConditionAuthorizer(
    options.permissionRules ?? defaultPermissionRuleset,
  );

  return async ({ action, input, credentials }) => {
    const guarded = PROXMOX_ACTION_GUARDS[action];
    if (!guarded) {
      return;
    }
    const { permission, about } = guarded;
    const [decision] = await options.permissions.authorizeConditional(
      [{ permission }],
      { credentials },
    );
    if (decision.result === AuthorizeResult.ALLOW) {
      return;
    }
    if (decision.result === AuthorizeResult.DENY) {
      throw notAllowed(
        `You are not allowed to run proxmox:${action}; it requires the "${permission.name}" permission`,
        permission.name,
      );
    }

    // With conditions: only for what they match.
    const instance = await options.instanceOf(
      typeof input.connection === 'string' ? input.connection : undefined,
    );
    let address: ProxmoxResourceAddress = { kind: 'instance', instance };
    let what = 'this Proxmox instance';
    if (about === 'guest') {
      address = { kind: 'guest', instance, vmid: Number(input.vmid) };
      what = `the guest ${input.vmid}`;
    } else if (about === 'node') {
      address = { kind: 'node', instance, node: String(input.node) };
      what = `the node "${input.node}"`;
    }
    const resource = await options.resources.find(address);
    // What is not there is nobody's to change.
    if (!resource || !matches(decision, resource)) {
      throw notAllowed(
        `You are not allowed to run proxmox:${action} for ${what}; your "${permission.name}" permission does not cover it`,
        permission.name,
      );
    }
  };
}
