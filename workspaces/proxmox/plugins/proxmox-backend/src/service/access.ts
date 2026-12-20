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
  BackstageCredentials,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { NotAllowedError } from '@backstage/errors';
import { notAllowed } from './audit';
import {
  AuthorizeResult,
  PolicyDecision,
  ResourcePermission,
} from '@backstage/plugin-permission-common';
import {
  PROXMOX_RESOURCE_TYPE,
  ProxmoxAccess,
  ProxmoxAccessLevel,
  proxmoxCapacityReadPermission,
  proxmoxEntityReadPermission,
  proxmoxGuestInfoReadPermission,
  proxmoxGuestProtectionReadPermission,
  proxmoxHealthReadPermission,
  proxmoxInventoryReadPermission,
  proxmoxMaintenanceReadPermission,
  proxmoxPermissions,
  proxmoxReportReadPermission,
  proxmoxTaskReadPermission,
  proxmoxUsageReadPermission,
} from '@backstage-community/plugin-proxmox-common';

/** A permission of the Proxmox plugins. */
export type ProxmoxPermission = ResourcePermission<
  typeof PROXMOX_RESOURCE_TYPE
>;

/** A permission that was asked for, and what the policy said about it. */
export type ProxmoxDecision = {
  permission: ProxmoxPermission;
  decision: PolicyDecision;
};

/** What each read permission is needed for, to say what was refused. */
const WHAT: Record<string, string> = {
  [proxmoxInventoryReadPermission.name]: 'view the Proxmox inventory',
  [proxmoxEntityReadPermission.name]:
    'view the Proxmox resources of catalog entities',
  [proxmoxUsageReadPermission.name]:
    'view the usage history of Proxmox resources',
  [proxmoxGuestInfoReadPermission.name]:
    'view what Proxmox guests report about themselves',
  [proxmoxGuestProtectionReadPermission.name]:
    'view the snapshots and backups of Proxmox guests',
  [proxmoxHealthReadPermission.name]: 'view the health of Proxmox instances',
  [proxmoxTaskReadPermission.name]: 'view the tasks of Proxmox',
  [proxmoxReportReadPermission.name]: 'view the Proxmox reports',
  [proxmoxCapacityReadPermission.name]: 'view the Proxmox capacity',
  [proxmoxMaintenanceReadPermission.name]:
    'view what is pending on the Proxmox nodes',
};

/**
 * Asks what the policy says about each of the permissions for whoever holds
 * the credentials, in one request. Throws for the first that is denied; a
 * conditional decision is for the caller to apply.
 */
export async function decideAccess(
  permissions: PermissionsService,
  credentials: BackstageCredentials,
  asked: ProxmoxPermission[],
): Promise<ProxmoxDecision[]> {
  const decisions = await permissions.authorizeConditional(
    asked.map(permission => ({ permission })),
    { credentials },
  );
  return asked.map((permission, index) => {
    const decision = decisions[index];
    if (decision.result === AuthorizeResult.DENY) {
      throw notAllowed(
        `You are not allowed to ${
          WHAT[permission.name] ?? 'do this'
        }; it requires the "${permission.name}" permission`,
        permission.name,
      );
    }
    return { permission, decision };
  });
}

/** The refusal for something a conditional decision does not cover. */
export function notCovered(permission: ProxmoxPermission): NotAllowedError {
  return notAllowed(
    permission.name === proxmoxInventoryReadPermission.name
      ? `You are not allowed to view this part of the Proxmox inventory; your "${permission.name}" permission does not cover it`
      : `You are not allowed to ${
          WHAT[permission.name] ?? 'do this'
        } here; your "${permission.name}" permission does not cover it`,
    permission.name,
  );
}

const LEVELS: Record<AuthorizeResult, ProxmoxAccessLevel> = {
  [AuthorizeResult.ALLOW]: 'allowed',
  [AuthorizeResult.CONDITIONAL]: 'limited',
  [AuthorizeResult.DENY]: 'denied',
};

/**
 * What the policy says about every permission of the Proxmox plugins for
 * whoever holds the credentials, before any resource is named.
 */
export async function summarizeAccess(
  permissions: PermissionsService,
  credentials: BackstageCredentials,
): Promise<ProxmoxAccess> {
  const decisions = await permissions.authorizeConditional(
    proxmoxPermissions.map(permission => ({ permission })),
    { credentials },
  );
  return {
    permissions: Object.fromEntries(
      proxmoxPermissions.map((permission, index) => [
        permission.name,
        LEVELS[decisions[index].result],
      ]),
    ),
  };
}
