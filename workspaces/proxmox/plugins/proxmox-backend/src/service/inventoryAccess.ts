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
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';

/**
 * Asks what the policy says about the view of the inventory of whoever
 * holds the credentials. Throws when it is denied; a conditional decision
 * is for the caller to apply.
 */
export async function decideInventoryAccess(
  permissions: PermissionsService,
  credentials: BackstageCredentials,
): Promise<PolicyDecision> {
  const [decision] = await permissions.authorizeConditional(
    [{ permission: proxmoxInventoryReadPermission }],
    { credentials },
  );
  if (decision.result === AuthorizeResult.DENY) {
    throw new NotAllowedError(
      `You are not allowed to view the Proxmox inventory; it requires the "${proxmoxInventoryReadPermission.name}" permission`,
    );
  }
  return decision;
}
