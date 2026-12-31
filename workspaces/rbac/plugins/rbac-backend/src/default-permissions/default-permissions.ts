/*
 * Copyright 2024 The Backstage Authors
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
import type {
  AuditorService,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { InputError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';

import {
  RoleBasedPolicy,
  type RoleConditionalPolicyDecision,
  isValidPermissionAction,
  permissionMappingAction,
} from '@backstage-community/plugin-rbac-common';
import { isEqual } from 'lodash';

import { ActionType, ConditionEvents } from '../auditor/auditor';
import {
  type ConditionalStorage,
  mappingEntriesConflict,
} from '../database/conditional-storage';
import type {
  RoleMetadataDao,
  RoleMetadataStorage,
} from '../database/role-metadata';
import type { EnforcerDelegate } from '../service/enforcer-delegate';
import {
  abortConditionalPolicyReconcile,
  diffConditionalPolicies,
  pendingDeleteIdsFromPlan,
  planConditionalReconcile,
  syncRolePolicies,
  toError,
} from '../helper';
import { ADMIN_ROLE_AUTHOR } from '../admin-permissions/admin-creation';
import {
  validateSource,
  validateEntityReference,
  validatePolicy,
} from '../validation/policies-validation';
import {
  readConditionValidationLimitsFromConfig,
  resolveConditionValidationLimits,
  validateRoleCondition,
} from '../validation/condition-validation';

const DEFAULT_ROLE_DESCRIPTION =
  'Role with default permissions for all users and groups.';

const DEFAULT_PERMISSIONS_CONF = 'permission.rbac.defaultPermissions';

const DEFAULT_PERMISSIONS_SOURCE = 'configuration';

/**
 * Rejects entries that could never be stored together: the same plugin and
 * resource type with overlapping permission mappings, as conditional storage
 * would refuse the second one.
 */
function assertNoOverlappingConditionalPolicies(
  policies: RoleConditionalPolicyDecision[],
  role: string,
): void {
  for (let i = 0; i < policies.length; i++) {
    for (let j = i + 1; j < policies.length; j++) {
      const a = policies[i];
      const b = policies[j];
      if (a.pluginId !== b.pluginId || a.resourceType !== b.resourceType) {
        continue;
      }
      const overlap = a.permissionMapping.find(entryA =>
        b.permissionMapping.some(entryB =>
          mappingEntriesConflict(entryA, entryB),
        ),
      );
      if (overlap !== undefined) {
        throw new InputError(
          `Default conditional permissions at index ${i} and ${j} for role '${role}' overlap: both apply to action '${permissionMappingAction(overlap)}' for plugin '${a.pluginId}' and resource type '${a.resourceType}'. Combine them into one entry, for example with 'anyOf'.`,
        );
      }
    }
  }
}

function conditionalPolicyEquals(
  stored: RoleConditionalPolicyDecision,
  desired: RoleConditionalPolicyDecision,
): boolean {
  return (
    stored.roleEntityRef === desired.roleEntityRef &&
    stored.pluginId === desired.pluginId &&
    stored.resourceType === desired.resourceType &&
    isEqual(stored.permissionMapping, desired.permissionMapping) &&
    isEqual(stored.conditions, desired.conditions)
  );
}

export class DefaultPermissionsReader {
  constructor(private readonly config: Config) {}

  readRole(): string | undefined {
    const defPermissionsConfig = this.config.getOptionalConfig(
      DEFAULT_PERMISSIONS_CONF,
    );
    let role: string | undefined;

    if (defPermissionsConfig) {
      role = defPermissionsConfig.getOptionalString('defaultRole');

      if (!role) {
        throw new InputError(
          'Default role is mandatory for defaultPermissions configuration. Please set a valid default role in the configuration.',
        );
      }

      const validationError = validateEntityReference(role, true);
      if (validationError) {
        throw new InputError(
          `Invalid default role '${role}': ${validationError.message}`,
        );
      }
    }

    return role;
  }

  readPolicies(): RoleBasedPolicy[] {
    const defPermissionsConfig = this.config.getOptionalConfig(
      DEFAULT_PERMISSIONS_CONF,
    );
    const role = this.readRole();

    let policies: RoleBasedPolicy[] = [];
    if (defPermissionsConfig) {
      const basicPermissions =
        defPermissionsConfig.getOptionalConfigArray('basicPermissions') ?? [];
      const conditionalPermissions =
        defPermissionsConfig.getOptionalConfigArray('conditionalPermissions') ??
        [];
      if (
        basicPermissions.length === 0 &&
        conditionalPermissions.length === 0
      ) {
        throw new InputError(
          `The default role '${role}' requires at least one entry in permission.rbac.defaultPermissions.basicPermissions or permission.rbac.defaultPermissions.conditionalPermissions.`,
        );
      }

      policies = basicPermissions.map(permission => {
        const permissionName = permission.getString('permission');
        const action = permission.getOptionalString('action');

        if (action && !isValidPermissionAction(action)) {
          throw new InputError(
            `Invalid action '${action}' for permission '${permissionName}'.`,
          );
        }

        return {
          entityReference: role,
          permission: permissionName,
          policy: action || 'use',
          effect: 'allow',
        };
      });

      policies.forEach(policy => {
        const validationError = validatePolicy(policy);
        if (validationError) {
          throw new InputError(
            `Invalid default permission policy for role '${role}': ${validationError.message}`,
          );
        }
      });
    }

    return policies;
  }

  /**
   * Whether `conditionalPermissions` is set. Only then does the configuration
   * manage the stored conditional policies of the default role.
   */
  hasConditionalPermissions(): boolean {
    return this.config.has(
      `${DEFAULT_PERMISSIONS_CONF}.conditionalPermissions`,
    );
  }

  readConditionalPolicies(): RoleConditionalPolicyDecision[] {
    const defPermissionsConfig = this.config.getOptionalConfig(
      DEFAULT_PERMISSIONS_CONF,
    );
    const role = this.readRole();

    const conditionalPermissions = defPermissionsConfig?.getOptionalConfigArray(
      'conditionalPermissions',
    );
    if (!role || !conditionalPermissions) {
      return [];
    }

    // Resolve limits outside the per-entry try/catch so invalid limits aren't reported as invalid entries.
    const limits = resolveConditionValidationLimits(
      readConditionValidationLimitsFromConfig(this.config),
    );

    const conditionalPolicies = conditionalPermissions.map((entry, index) => {
      // Only known fields are read, so the role and result can't be overridden from config.
      const condition = {
        result: AuthorizeResult.CONDITIONAL,
        roleEntityRef: role,
        pluginId: entry.getOptionalString('pluginId'),
        resourceType: entry.getOptionalString('resourceType'),
        permissionMapping: entry.getOptional('permissionMapping'),
        conditions: entry.getOptional('conditions'),
      } as RoleConditionalPolicyDecision;

      try {
        validateRoleCondition(condition, limits);
      } catch (err) {
        throw new InputError(
          `Invalid default conditional permission at index ${index} for role '${role}': ${err.message}`,
        );
      }

      return condition;
    });

    assertNoOverlappingConditionalPolicies(conditionalPolicies, role);

    return conditionalPolicies;
  }
}

export class DefaultPermissionsSyncher {
  constructor(
    private readonly roleMetadataStorage: RoleMetadataStorage,
    private readonly enforcer: EnforcerDelegate,
    private readonly defaultPermissionsReader: DefaultPermissionsReader,
    private readonly conditionalStorage: ConditionalStorage,
    private readonly auditor: AuditorService,
    private readonly logger: LoggerService,
  ) {}

  public async sync() {
    const policies = this.defaultPermissionsReader.readPolicies();
    const roleEntityRef = this.defaultPermissionsReader.readRole();
    // Read conditional permissions before syncing anything so invalid config fails early.
    const conditionalPolicies =
      this.defaultPermissionsReader.readConditionalPolicies();

    const prevDefRole = await this.roleMetadataStorage.getDefaultRole();

    const err = await validateSource('configuration', prevDefRole);
    if (err) {
      throw new Error(
        `Detected previous default role with incompatible source: ${err.message}`,
      );
    }

    if (!roleEntityRef) {
      if (prevDefRole) {
        const pls = await this.enforcer.getFilteredPolicy(
          0,
          prevDefRole.roleEntityRef,
        );
        if (pls.length > 0) {
          await this.enforcer.removePolicies(pls);
        }
        await this.syncConditionalPolicies(prevDefRole.roleEntityRef, []);
        await this.roleMetadataStorage.removeRoleMetadata(
          prevDefRole.roleEntityRef,
        );
      }

      return;
    }

    // Clean up orphaned permissions if role name changed
    if (prevDefRole && prevDefRole.roleEntityRef !== roleEntityRef) {
      const oldPolicies = await this.enforcer.getFilteredPolicy(
        0,
        prevDefRole.roleEntityRef,
      );
      if (oldPolicies.length > 0) {
        await this.enforcer.removePolicies(oldPolicies);
      }
      await this.syncConditionalPolicies(prevDefRole.roleEntityRef, []);
    }

    const casbinPolicies: string[][] = policies.map(p => [
      p.entityReference!,
      p.permission!,
      p.policy!,
      p.effect!,
    ]);

    await this.roleMetadataStorage.syncDefaultRoleMetadata(roleEntityRef);
    await syncRolePolicies(this.enforcer, roleEntityRef, casbinPolicies);
    // Leave stored conditions, such as ones added earlier through the REST API,
    // untouched unless the configuration manages them.
    if (this.defaultPermissionsReader.hasConditionalPermissions()) {
      await this.syncConditionalPolicies(roleEntityRef, conditionalPolicies);
    }
  }

  /**
   * Makes the stored conditional policies of a role match the desired ones.
   * An empty list removes all stored conditional policies of the role.
   */
  private async syncConditionalPolicies(
    roleEntityRef: string,
    desired: RoleConditionalPolicyDecision[],
  ): Promise<void> {
    const stored =
      await this.conditionalStorage.filterConditions(roleEntityRef);
    const diff = diffConditionalPolicies(
      stored,
      desired,
      conditionalPolicyEquals,
    );

    if (diff.toAdd.length === 0 && diff.toRemove.length === 0) {
      return;
    }

    try {
      const plan = planConditionalReconcile(diff.toAdd, diff.toRemove, item =>
        item.permissionMapping.map(permissionMappingAction),
      );
      const pendingDeleteIds = pendingDeleteIdsFromPlan(plan);

      for (const update of plan.updates) {
        await this.persistConditionWrite(
          ActionType.UPDATE,
          update.desired,
          () =>
            this.conditionalStorage.updateCondition(
              update.stored.id!,
              update.desired,
              undefined,
              pendingDeleteIds,
            ),
        );
      }

      for (const condition of plan.creates) {
        await this.persistConditionWrite(ActionType.CREATE, condition, () =>
          this.conditionalStorage.createCondition(condition, pendingDeleteIds),
        );
      }

      for (const condition of plan.deletes) {
        await this.persistConditionWrite(ActionType.DELETE, condition, () =>
          this.conditionalStorage.deleteCondition(condition.id!),
        );
      }
    } catch (error) {
      const err = toError(error);
      await abortConditionalPolicyReconcile({
        logger: this.logger,
        auditor: this.auditor,
        source: DEFAULT_PERMISSIONS_SOURCE,
        abortEventId: ConditionEvents.CONDITION_WRITE,
        pendingAdds: diff.toAdd.length,
        pendingRemoves: diff.toRemove.length,
        pluginIds: [...new Set(diff.toAdd.map(c => c.pluginId))],
        error: err,
      });
      // Stop the startup instead of running with the new basic permissions and
      // the old conditional permissions.
      throw err;
    }
  }

  private async persistConditionWrite(
    actionType: string,
    condition: RoleConditionalPolicyDecision,
    write: () => Promise<unknown>,
  ): Promise<void> {
    const auditorEvent = await this.auditor.createEvent({
      eventId: ConditionEvents.CONDITION_WRITE,
      severityLevel: 'medium',
      meta: { actionType, source: DEFAULT_PERMISSIONS_SOURCE },
    });

    try {
      await write();
      await auditorEvent.success({ meta: { condition } });
    } catch (error) {
      await auditorEvent.fail({ error, meta: { condition } });
      throw error;
    }
  }
}

export function buildDefaultRoleMetadata(
  defaultRoleRef: string,
): RoleMetadataDao {
  return {
    roleEntityRef: defaultRoleRef,
    author: ADMIN_ROLE_AUTHOR,
    source: 'configuration',
    isDefault: true,
    description: DEFAULT_ROLE_DESCRIPTION,
    modifiedBy: ADMIN_ROLE_AUTHOR,
    lastModified: new Date().toUTCString(),
    createdAt: new Date().toUTCString(),
  };
}
