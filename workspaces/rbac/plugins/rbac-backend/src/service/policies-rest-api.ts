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
  AuthService,
  BackstageCredentials,
  BackstageServicePrincipal,
  BackstageUserPrincipal,
  HttpAuthService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { parseEntityRef } from '@backstage/catalog-model';
import {
  ConflictError,
  InputError,
  NotAllowedError,
  NotFoundError,
  ServiceUnavailableError,
} from '@backstage/errors';
import {
  AuthorizeResult,
  BasicPermission,
  MetadataResponse,
  PolicyDecision,
  ResourcePermission,
} from '@backstage/plugin-permission-common';

import express, { Request } from 'express';
import { isEmpty, isEqual } from 'lodash';
import type { ParsedQs } from 'qs';

import {
  policyEntityCreatePermission,
  policyEntityDeletePermission,
  policyEntityReadPermission,
  policyEntityUpdatePermission,
  type PermissionAction,
  type Role,
  type RoleBasedPolicy,
  type RoleConditionalPolicyDecision,
} from '@backstage-community/plugin-rbac-common';
import type { RBACProvider } from '@backstage-community/plugin-rbac-node';

import { setAuditorError, logAuditorEvent } from '../auditor/rest-interceptor';
import { ConditionalStorage } from '../database/conditional-storage';
import {
  daoToMetadata,
  RoleMetadataDao,
  RoleMetadataStorage,
} from '../database/role-metadata';
import {
  buildRoleSourceMap,
  deepSortedEqual,
  isPermissionAction,
  policyToString,
  matches,
} from '../helper';
import {
  type ConditionValidationLimits,
  validateRoleCondition,
} from '../validation/condition-validation';
import {
  isPermissionInfo,
  type PermissionMapping,
} from '@backstage-community/plugin-rbac-common';
import {
  validateEntityReference,
  validatePolicy,
  validateRole,
  validateSource,
} from '../validation/policies-validation';
import { AccessCheckService } from './access-check';
import { registerAccessCheckRoutes } from './access-check-routes';
import { EnforcerDelegate } from './enforcer-delegate';
import { PluginPermissionMetadataCollector } from './plugin-endpoints';
import { RBACRouterOptions } from './policy-builder';
import { conditionTransformerFunc, RBACFilters } from '../permissions';
import { registerPermissionDefinitionRoutes } from './permission-definition-routes';
import { PermissionDependentPluginStore } from '../database/extra-permission-enabled-plugins-storage';
import { ExtendablePluginIdProvider } from './extendable-id-provider';
import { createRouter } from './router';

function validateNamedPermissionMapping(
  permissionMapping: PermissionMapping[],
): void {
  const actionOnlyEntry = permissionMapping.find(
    entry => !isPermissionInfo(entry),
  );
  if (actionOnlyEntry) {
    throw new InputError(
      `REST API requires permissionMapping entries to include permission name, ` +
        `e.g. {name: "catalog.entity.read", action: "read"}. ` +
        `Received plain action: '${actionOnlyEntry}'. ` +
        `Action-only (broad) format is supported in YAML conditional policies file and provider extension point.`,
    );
  }
}

function validateRulesAreDeclared(
  conditions: RoleConditionalPolicyDecision['conditions'],
  pluginId: string,
  declaredRules: MetadataResponse['rules'],
): void {
  if ('not' in conditions) {
    validateRulesAreDeclared(conditions.not, pluginId, declaredRules);
    return;
  }
  if ('allOf' in conditions) {
    for (const condition of conditions.allOf) {
      validateRulesAreDeclared(condition, pluginId, declaredRules);
    }
    return;
  }
  if ('anyOf' in conditions) {
    for (const condition of conditions.anyOf) {
      validateRulesAreDeclared(condition, pluginId, declaredRules);
    }
    return;
  }

  const { rule, resourceType } = conditions;
  if (
    !declaredRules.some(
      declared =>
        declared.name === rule && declared.resourceType === resourceType,
    )
  ) {
    throw new InputError(
      `Rule '${rule}' with resource type '${resourceType}' is not declared by plugin '${pluginId}'`,
    );
  }
}

export async function authorizeConditional(
  request: Request,
  permission: ResourcePermission<'policy-entity'> | BasicPermission,
  deps: {
    auth: AuthService;
    httpAuth: HttpAuthService;
    permissions: PermissionsService;
  },
): Promise<{
  decision: PolicyDecision;
  credentials: BackstageCredentials<
    BackstageUserPrincipal | BackstageServicePrincipal
  >;
}> {
  const { auth, httpAuth, permissions } = deps;

  const credentials = await httpAuth.credentials(request, {
    allow: ['user', 'service'],
  });

  // allow service to service communication, but only with read permission
  if (
    auth.isPrincipal(credentials, 'service') &&
    permission !== policyEntityReadPermission
  ) {
    throw new NotAllowedError(
      `Only credential principal with type 'user' permitted to modify permissions`,
    );
  }

  let decision: PolicyDecision;
  if (permission.type === 'resource') {
    decision = (
      await permissions.authorizeConditional([{ permission }], {
        credentials,
      })
    )[0];
  } else {
    decision = (
      await permissions.authorize([{ permission }], {
        credentials,
      })
    )[0];
  }

  if (decision.result === AuthorizeResult.DENY) {
    throw new NotAllowedError(); // 403
  }

  return { decision, credentials };
}

export class PoliciesServer {
  constructor(
    private readonly options: RBACRouterOptions,
    private readonly enforcer: EnforcerDelegate,
    private readonly conditionalStorage: ConditionalStorage,
    private readonly pluginPermMetaData: PluginPermissionMetadataCollector,
    private readonly roleMetadata: RoleMetadataStorage,
    private readonly extraPluginsIdStorage: PermissionDependentPluginStore,
    private readonly pluginIdProvider: ExtendablePluginIdProvider,
    private readonly conditionValidationLimits: ConditionValidationLimits,
    private readonly rbacProviders?: RBACProvider[],
  ) {}

  async serve(): Promise<express.Router> {
    const router = await createRouter(this.options);

    const { logger, auditor, permissionsRegistry } = this.options;

    const defRoleMeta = this.roleMetadata.getCachedDefaultRoleMetadata();
    let defRole: Role | undefined;
    if (defRoleMeta) {
      defRole = {
        name: defRoleMeta.roleEntityRef,
        memberReferences: [],
        metadata: daoToMetadata(defRoleMeta),
      };
    }

    const isPluginEnabled =
      this.options.config.getOptionalBoolean('permission.enabled');
    if (!isPluginEnabled) {
      return router;
    }

    const transformConditions = conditionTransformerFunc(permissionsRegistry);

    router.get('/', async (request, response) => {
      await authorizeConditional(
        request,
        policyEntityReadPermission,
        this.options,
      );

      response.send({ status: 'Authorized' });
    });

    // Policy CRUD

    router.get(
      '/policies',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityReadPermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roleMetadata =
          await this.roleMetadata.filterForOwnerRoleMetadata(conditionsFilter);

        let policies: string[][] = [];
        if (this.isPolicyFilterEnabled(request)) {
          const entityRef = this.getFirstQuery(request.query.entityRef);
          const permission = this.getFirstQuery(request.query.permission);
          const policy = this.getFirstQuery(request.query.policy);
          const effect = this.getFirstQuery(request.query.effect);

          const matchedRoleName = roleMetadata.flatMap(
            role => role.roleEntityRef,
          );

          const filter: string[] = [entityRef, permission, policy, effect];
          policies = matchedRoleName.includes(entityRef)
            ? await this.enforcer.getFilteredPolicy(0, ...filter)
            : [];
        } else if (roleMetadata.length > 0) {
          policies = await this.enforcer.getFilteredPolicy(
            0,
            ...roleMetadata.map(role => [role.roleEntityRef]),
          );
        }

        const body = await this.transformPolicyArray(...policies);
        // TODO: Temporary workaround to prevent breakages after the removal of the resource type `policy-entity` from the permission `policy.entity.create`
        body.map(policy => {
          if (
            policy.permission === 'policy-entity' &&
            policy.policy === 'create'
          ) {
            policy.permission = 'policy.entity.create';
            logger.warn(
              `Permission policy with resource type 'policy-entity' and action 'create' has been removed. Please consider updating policy ${[policy.entityReference, 'policy-entity', policy.policy, policy.effect]} to use 'policy.entity.create' instead of 'policy-entity' from source ${policy.metadata?.source}`,
            );
          }
        });

        response.json(body);
      },
    );

    router.get(
      '/policies/:kind/:namespace/:name',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityReadPermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roleMetadata =
          await this.roleMetadata.filterForOwnerRoleMetadata(conditionsFilter);

        const matchedRoleName = roleMetadata.flatMap(role => {
          return role.roleEntityRef;
        });

        const entityRef = this.getEntityReference(request);

        const policy = matchedRoleName.includes(entityRef)
          ? await this.enforcer.getFilteredPolicy(0, entityRef)
          : [];
        if (policy.length !== 0) {
          const body = await this.transformPolicyArray(...policy);
          // TODO: Temporary workaround to prevent breakages after the removal of the resource type `policy-entity` from the permission `policy.entity.create`
          body.map(bodyPolicy => {
            if (
              bodyPolicy.permission === 'policy-entity' &&
              bodyPolicy.policy === 'create'
            ) {
              bodyPolicy.permission = 'policy.entity.create';
              logger.warn(
                `Permission policy with resource type 'policy-entity' and action 'create' has been removed. Please consider updating policy ${[bodyPolicy.entityReference, 'policy-entity', bodyPolicy.policy, bodyPolicy.effect]} to use 'policy.entity.create' instead of 'policy-entity' from source ${bodyPolicy.metadata?.source}`,
              );
            }
          });

          response.json(body);
        } else {
          throw new NotFoundError(); // 404
        }
      },
    );

    router.delete(
      '/policies/:kind/:namespace/:name',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityDeletePermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const entityRef = this.getEntityReference(request);

        const policyRaw = this.getPolicyArrayFromBody(request.body);

        policyRaw.forEach(element => {
          element.entityReference = entityRef;
        });

        const processedPolicies = await this.processPolicies(
          policyRaw,
          true,
          undefined,
          conditionsFilter,
        );

        await this.enforcer.removePolicies(processedPolicies);

        response.locals.meta = { policies: processedPolicies }; // auditor

        response.status(204).end();
      },
    );

    router.post(
      '/policies',
      logAuditorEvent(auditor),
      async (request, response) => {
        await authorizeConditional(
          request,
          policyEntityCreatePermission,
          this.options,
        );

        const policyRaw = this.getPolicyArrayFromBody(request.body);

        const processedPolicies = await this.processPolicies(
          policyRaw,
          false,
          undefined,
        );

        await this.enforcer.addPolicies(processedPolicies);

        response.locals.meta = { policies: processedPolicies }; // auditor

        response.status(201).end();
      },
    );

    router.put(
      '/policies/:kind/:namespace/:name',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityUpdatePermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const entityRef = this.getEntityReference(request);

        const oldPolicyRaw: RoleBasedPolicy[] = request.body.oldPolicy;
        if (isEmpty(oldPolicyRaw)) {
          throw new InputError(`'oldPolicy' object must be present`); // 400
        }
        const newPolicyRaw: RoleBasedPolicy[] = request.body.newPolicy;
        if (isEmpty(newPolicyRaw)) {
          throw new InputError(`'newPolicy' object must be present`); // 400
        }

        [...oldPolicyRaw, ...newPolicyRaw].forEach(element => {
          element.entityReference = entityRef;
        });

        const processedOldPolicy = await this.processPolicies(
          oldPolicyRaw,
          true,
          'old policy',
          conditionsFilter,
        );

        oldPolicyRaw.sort((a, b) =>
          a.permission === b.permission
            ? this.nameSort(a.policy!, b.policy!)
            : this.nameSort(a.permission!, b.permission!),
        );

        newPolicyRaw.sort((a, b) =>
          a.permission === b.permission
            ? this.nameSort(a.policy!, b.policy!)
            : this.nameSort(a.permission!, b.permission!),
        );

        if (
          isEqual(oldPolicyRaw, newPolicyRaw) &&
          !oldPolicyRaw.some(isEmpty)
        ) {
          response.status(204).end();
        } else if (oldPolicyRaw.length > newPolicyRaw.length) {
          throw new InputError(
            `'oldPolicy' object has more permission policies compared to 'newPolicy' object`,
          );
        }

        const processedNewPolicy = await this.processPolicies(
          newPolicyRaw,
          false,
          'new policy',
          conditionsFilter,
        );

        await this.enforcer.updatePolicies(
          processedOldPolicy,
          processedNewPolicy,
        );

        response.locals.meta = { policies: processedNewPolicy }; // auditor

        response.status(200).end();
      },
    );

    // Role CRUD

    router.get(
      '/roles',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityReadPermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roles = await this.enforcer.getGroupingPolicy();
        const body = await this.transformRoleArray(conditionsFilter, ...roles);

        if (defRole) {
          body.push(defRole);
        }

        response.json(body);
      },
    );

    router.get(
      '/roles/:kind/:namespace/:name',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityReadPermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roleEntityRef = this.getEntityReference(request, true);

        let body: Role[];
        if (defRole && roleEntityRef === defRole.name) {
          body = [defRole];
        } else {
          const role = await this.enforcer.getFilteredGroupingPolicy(
            1,
            roleEntityRef,
          );
          body = await this.transformRoleArray(conditionsFilter, ...role);
        }
        if (body.length !== 0) {
          response.json(body);
        } else {
          throw new NotFoundError(); // 404
        }
      },
    );

    router.post(
      '/roles',
      logAuditorEvent(auditor),
      async (request, response) => {
        const uniqueItems = new Set<string>();
        const { credentials } = await authorizeConditional(
          request,
          policyEntityCreatePermission,
          this.options,
        );

        const roleRaw: Role = request.body;
        let err = validateRole(roleRaw);
        if (err) {
          throw new InputError( // 400
            `Invalid role definition. Cause: ${err.message}`,
          );
        }
        this.transformMemberReferencesToLowercase(roleRaw);

        const rMetadata = await this.roleMetadata.findRoleMetadata(
          roleRaw.name,
        );

        err = await validateSource('rest', rMetadata);
        if (err) {
          throw new NotAllowedError(`Unable to add role: ${err.message}`);
        }

        const roles = this.transformRoleToArray(roleRaw);

        for (const role of roles) {
          if (await this.enforcer.hasGroupingPolicy(...role)) {
            throw new ConflictError(); // 409
          }
          const roleString = JSON.stringify(role);

          if (uniqueItems.has(roleString)) {
            throw new ConflictError(
              `Duplicate role members found; ${role.at(0)}, ${role.at(
                1,
              )} is a duplicate`,
            );
          } else {
            uniqueItems.add(roleString);
          }
        }

        const modifiedBy = (
          credentials as BackstageCredentials<BackstageUserPrincipal>
        ).principal.userEntityRef;
        const metadata: RoleMetadataDao = {
          roleEntityRef: roleRaw.name,
          source: 'rest',
          description: roleRaw.metadata?.description ?? '',
          author: modifiedBy,
          modifiedBy,
          owner: roleRaw.metadata?.owner ?? modifiedBy,
        };

        await this.enforcer.addGroupingPolicies(roles, metadata);

        response.locals.meta = { ...metadata, members: roles.map(gp => gp[0]) }; // auditor

        response.status(201).end();
      },
    );

    router.put(
      '/roles/:kind/:namespace/:name',
      logAuditorEvent(auditor),
      async (request, response) => {
        const uniqueItems = new Set<string>();
        let conditionsFilter: RBACFilters | undefined;
        const { decision, credentials } = await authorizeConditional(
          request,
          policyEntityUpdatePermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roleEntityRef = this.getEntityReference(request, true);

        const oldRoleRaw: Role = request.body.oldRole;

        if (!oldRoleRaw) {
          throw new InputError(`'oldRole' object must be present`); // 400
        }
        const newRoleRaw: Role = request.body.newRole;
        if (!newRoleRaw) {
          throw new InputError(`'newRole' object must be present`); // 400
        }

        oldRoleRaw.name = roleEntityRef;
        let err = validateRole(oldRoleRaw);
        if (err) {
          throw new InputError( // 400
            `Invalid old role object. Cause: ${err.message}`,
          );
        }
        err = validateRole(newRoleRaw);
        if (err) {
          throw new InputError( // 400
            `Invalid new role object. Cause: ${err.message}`,
          );
        }
        this.transformMemberReferencesToLowercase(oldRoleRaw);
        this.transformMemberReferencesToLowercase(newRoleRaw);

        const oldRole = this.transformRoleToArray(oldRoleRaw);
        const newRole = this.transformRoleToArray(newRoleRaw);
        // todo shell we allow newRole with an empty array?...

        const modifiedBy = (
          credentials as BackstageCredentials<BackstageUserPrincipal>
        ).principal.userEntityRef;
        const newMetadata: RoleMetadataDao = {
          ...newRoleRaw.metadata,
          source: newRoleRaw.metadata?.source ?? 'rest',
          roleEntityRef: newRoleRaw.name,
          modifiedBy,
          owner: newRoleRaw.metadata?.owner ?? '',
        };

        const oldMetadata =
          await this.roleMetadata.findRoleMetadata(roleEntityRef);
        if (!oldMetadata) {
          throw new NotFoundError(
            `Unable to find metadata for ${roleEntityRef}`,
          );
        }

        err = await validateSource('rest', oldMetadata);
        if (err) {
          throw new NotAllowedError(`Unable to edit role: ${err.message}`);
        }

        if (!matches(daoToMetadata(oldMetadata), conditionsFilter)) {
          throw new NotAllowedError(); // 403
        }

        // Owner is compared only when the request sends one, so a client that
        // omits it still gets a no-op instead of clearing the stored owner.
        const isSameOwner =
          newRoleRaw.metadata?.owner === undefined ||
          (oldMetadata.owner ?? '') === newMetadata.owner;
        if (
          isEqual(oldRole, newRole) &&
          isSameOwner &&
          deepSortedEqual(oldMetadata, newMetadata, [
            'author',
            'modifiedBy',
            'createdAt',
            'lastModified',
            'owner',
          ])
        ) {
          // no content: old role and new role are equal and their metadata too
          response.status(204).end();
          return;
        }

        for (const role of newRole) {
          const hasRole = oldRole.some(element => {
            return isEqual(element, role);
          });
          // if the role is already part of old role and is a grouping policy we want to skip returning a conflict error
          // to allow for other roles to be checked and added
          if (await this.enforcer.hasGroupingPolicy(...role)) {
            if (!hasRole) {
              throw new ConflictError(); // 409
            }
          }
          const roleString = JSON.stringify(role);

          if (uniqueItems.has(roleString)) {
            throw new ConflictError(
              `Duplicate role members found; ${role.at(0)}, ${role.at(
                1,
              )} is a duplicate`,
            );
          } else {
            uniqueItems.add(roleString);
          }
        }

        uniqueItems.clear();
        for (const role of oldRole) {
          if (!(await this.enforcer.hasGroupingPolicy(...role))) {
            throw new NotFoundError(
              `Member reference: ${role[0]} was not found for role ${roleEntityRef}`,
            ); // 404
          }
          const roleString = JSON.stringify(role);

          if (uniqueItems.has(roleString)) {
            throw new ConflictError(
              `Duplicate role members found; ${role.at(0)}, ${role.at(
                1,
              )} is a duplicate`,
            );
          } else {
            uniqueItems.add(roleString);
          }
        }

        await this.enforcer.updateGroupingPolicies(
          oldRole,
          newRole,
          newMetadata,
        );

        let message = `Updated ${oldMetadata.roleEntityRef}.`;
        if (newMetadata.roleEntityRef !== oldMetadata.roleEntityRef) {
          message = `${message}. Role entity reference renamed to ${newMetadata.roleEntityRef}`;
        }
        response.locals.meta = {
          ...newMetadata,
          members: newRole.map(gp => gp[0]),
        }; // auditor

        response.status(200).end();
      },
    );

    router.delete(
      '/roles/:kind/:namespace/:name',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision, credentials } = await authorizeConditional(
          request,
          policyEntityDeletePermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roleEntityRef = this.getEntityReference(request, true);

        const currentMetadata =
          await this.roleMetadata.findRoleMetadata(roleEntityRef);

        if (
          !currentMetadata ||
          !matches(daoToMetadata(currentMetadata), conditionsFilter)
        ) {
          throw new NotAllowedError(); // 403
        }

        const err = await validateSource('rest', currentMetadata);
        if (err) {
          throw new NotAllowedError(`Unable to delete role: ${err.message}`);
        }

        let roleMembers = [];
        if (request.query.memberReferences) {
          const memberReference = this.getFirstQuery(
            request.query.memberReferences!,
          ).toLocaleLowerCase('en-US');
          const gp = await this.enforcer.getFilteredGroupingPolicy(
            0,
            memberReference,
            roleEntityRef,
          );
          if (gp.length > 0) {
            roleMembers.push(gp[0]);
          } else {
            throw new NotFoundError(
              `role member '${memberReference}' was not found`,
            ); // 404
          }
        } else {
          roleMembers = await this.enforcer.getFilteredGroupingPolicy(
            1,
            roleEntityRef,
          );
        }

        for (const role of roleMembers) {
          if (!(await this.enforcer.hasGroupingPolicy(...role))) {
            throw new NotFoundError(`role member '${role[0]}' was not found`);
          }
        }

        const modifiedBy = (
          credentials as BackstageCredentials<BackstageUserPrincipal>
        ).principal.userEntityRef;
        const metadata: RoleMetadataDao = {
          roleEntityRef,
          source: 'rest',
          modifiedBy,
        };

        await this.enforcer.removeGroupingPolicies(
          roleMembers,
          metadata,
          false,
        );

        response.locals.meta = {
          ...metadata,
          members: roleMembers.map(gp => gp[0]),
        }; // auditor

        response.status(204).end();
      },
    );

    router.get(
      '/roles/conditions',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityReadPermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roleMetadata =
          await this.roleMetadata.filterForOwnerRoleMetadata(conditionsFilter);

        const matchedRoleName = roleMetadata.flatMap(role => {
          return role.roleEntityRef;
        });

        const conditions = await this.conditionalStorage.filterConditions(
          this.getFirstQuery(request.query.roleEntityRef),
          this.getFirstQuery(request.query.pluginId),
          this.getFirstQuery(request.query.resourceType),
          this.getActionQueries(request.query.actions),
        );

        const body = conditions.filter(condition =>
          matchedRoleName.includes(condition.roleEntityRef),
        );

        response.json(body);
      },
    );

    router.post(
      '/roles/conditions',
      logAuditorEvent(auditor),
      async (request, response) => {
        await authorizeConditional(
          request,
          policyEntityCreatePermission,
          this.options,
        );

        const roleConditionPolicy: RoleConditionalPolicyDecision = request.body;
        validateRoleCondition(
          roleConditionPolicy,
          this.conditionValidationLimits,
        );
        validateNamedPermissionMapping(roleConditionPolicy.permissionMapping);
        await this.validateConditionRules(roleConditionPolicy);

        const roleMetadata = await this.roleMetadata.findRoleMetadata(
          roleConditionPolicy.roleEntityRef,
        );
        const err = await validateSource('rest', roleMetadata);
        if (err) {
          throw new NotAllowedError(
            `Unable to create conditional policy: ${err.message}`,
          );
        }

        const id =
          await this.conditionalStorage.createCondition(roleConditionPolicy);

        const body = { id: id };

        response.locals.meta = { condition: roleConditionPolicy }; // auditor

        response.status(201).json(body);
      },
    );

    router.get(
      '/roles/conditions/:id',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityReadPermission,
          this.options,
        );

        const id: number = parseInt(request.params.id, 10);
        if (isNaN(id)) {
          throw new InputError('Id is not a valid number.');
        }

        const condition = await this.conditionalStorage.getCondition(id);
        if (!condition) {
          throw new NotFoundError();
        }

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const roleMetadata =
          await this.roleMetadata.filterForOwnerRoleMetadata(conditionsFilter);

        const matchedRoleName = roleMetadata.flatMap(role => {
          return role.roleEntityRef;
        });

        const body: RoleConditionalPolicyDecision | [] =
          matchedRoleName.includes(condition.roleEntityRef) ? condition : [];

        response.json(body);
      },
    );

    router.delete(
      '/roles/conditions/:id',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityDeletePermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const id: number = parseInt(request.params.id, 10);
        if (isNaN(id)) {
          throw new InputError('Id is not a valid number.');
        }

        const condition = await this.conditionalStorage.getCondition(id);
        if (!condition) {
          throw new NotFoundError(`Condition with id ${id} was not found`);
        }

        const roleMetadata = await this.roleMetadata.findRoleMetadata(
          condition.roleEntityRef,
        );

        if (
          !roleMetadata ||
          !matches(daoToMetadata(roleMetadata), conditionsFilter)
        ) {
          throw new NotAllowedError(); // 403
        }

        const err = await validateSource('rest', roleMetadata);
        if (err) {
          throw new NotAllowedError(
            `Unable to delete conditional policy: ${err.message}`,
          );
        }

        await this.conditionalStorage.deleteCondition(id);
        response.locals.meta = { condition }; // auditor

        response.status(204).end();
      },
    );

    router.put(
      '/roles/conditions/:id',
      logAuditorEvent(auditor),
      async (request, response) => {
        let conditionsFilter: RBACFilters | undefined;
        const { decision } = await authorizeConditional(
          request,
          policyEntityUpdatePermission,
          this.options,
        );

        if (decision.result === AuthorizeResult.CONDITIONAL) {
          conditionsFilter = transformConditions(decision.conditions);
        }

        const id: number = parseInt(request.params.id, 10);
        if (isNaN(id)) {
          throw new InputError('Id is not a valid number.');
        }

        const condition = await this.conditionalStorage.getCondition(id);

        if (!condition) {
          throw new NotFoundError(`Condition with id ${id} was not found`);
        }

        const roleMetadata = await this.roleMetadata.findRoleMetadata(
          condition.roleEntityRef,
        );

        if (
          !roleMetadata ||
          !matches(daoToMetadata(roleMetadata), conditionsFilter)
        ) {
          throw new NotAllowedError(); // 403
        }

        let err = await validateSource('rest', roleMetadata);
        if (err) {
          throw new NotAllowedError(
            `Unable to update conditional policy: ${err.message}`,
          );
        }

        const roleConditionPolicy: RoleConditionalPolicyDecision = request.body;

        validateRoleCondition(
          roleConditionPolicy,
          this.conditionValidationLimits,
        );
        validateNamedPermissionMapping(roleConditionPolicy.permissionMapping);
        await this.validateConditionRules(roleConditionPolicy);

        // The update can move the condition to another role, so check that
        // role's source too.
        if (roleConditionPolicy.roleEntityRef !== condition.roleEntityRef) {
          const newRoleMetadata = await this.roleMetadata.findRoleMetadata(
            roleConditionPolicy.roleEntityRef,
          );
          err = await validateSource('rest', newRoleMetadata);
          if (err) {
            throw new NotAllowedError(
              `Unable to update conditional policy: ${err.message}`,
            );
          }
        }

        await this.conditionalStorage.updateCondition(id, roleConditionPolicy);

        response.locals.meta = { condition: roleConditionPolicy }; // auditor

        response.status(200).end();
      },
    );

    router.post(
      '/refresh/:id',
      logAuditorEvent(auditor),
      async (request, response) => {
        await authorizeConditional(
          request,
          policyEntityCreatePermission,
          this.options,
        );

        if (!this.rbacProviders) {
          throw new NotFoundError(`No RBAC providers were found`);
        }

        const idProvider = this.rbacProviders.find(provider => {
          const id = provider.getProviderName();
          return id === request.params.id;
        });

        if (!idProvider) {
          throw new NotFoundError(
            `The RBAC provider ${request.params.id} was not found`,
          );
        }

        await idProvider.refresh();
        response.status(200).end();
      },
    );

    registerPermissionDefinitionRoutes(
      router,
      this.pluginPermMetaData,
      this.pluginIdProvider,
      this.extraPluginsIdStorage,
      this.options,
    );

    registerAccessCheckRoutes(
      router,
      new AccessCheckService(
        this.enforcer,
        this.conditionalStorage,
        this.options.config,
      ),
      this.pluginPermMetaData,
      this.options,
    );

    router.use(setAuditorError());

    return router;
  }

  // Not part of validateRoleCondition: the YAML watcher and providers share
  // it and must not depend on other plugins being reachable at startup.
  private async validateConditionRules(
    roleConditionPolicy: RoleConditionalPolicyDecision,
  ): Promise<void> {
    const { auth } = this.options;
    const { pluginId, conditions } = roleConditionPolicy;

    const { token } = await auth.getPluginRequestToken({
      onBehalfOf: await auth.getOwnServiceCredentials(),
      targetPluginId: pluginId,
    });
    const metadata = await this.pluginPermMetaData.getMetadataByPluginId(
      pluginId,
      token,
    );
    if (!metadata) {
      throw new ServiceUnavailableError( // 503
        `Unable to verify the condition rules: permission metadata of plugin '${pluginId}' could not be retrieved`,
      );
    }

    validateRulesAreDeclared(conditions, pluginId, metadata.rules);
  }

  getEntityReference(request: Request, role?: boolean): string {
    const kind = request.params.kind;
    const namespace = request.params.namespace;
    const name = request.params.name;
    const entityRef = `${kind}:${namespace}/${name}`;

    const err = validateEntityReference(entityRef, role);
    if (err) {
      throw new InputError(err.message);
    }

    return entityRef;
  }

  async transformPolicyArray(
    ...policies: string[][]
  ): Promise<RoleBasedPolicy[]> {
    const roleToSourceMap = await buildRoleSourceMap(
      policies,
      this.roleMetadata,
    );

    const roleBasedPolices: RoleBasedPolicy[] = [];
    for (const p of policies) {
      const [entityReference, permission, policy, effect] = p;
      roleBasedPolices.push({
        entityReference,
        permission,
        policy,
        effect,
        metadata: { source: roleToSourceMap.get(entityReference)! },
      });
    }

    return roleBasedPolices;
  }

  async transformRoleArray(
    filter?: RBACFilters,
    ...roles: string[][]
  ): Promise<Role[]> {
    const combinedRoles: { [key: string]: string[] } = {};

    roles.forEach(([value, role]) => {
      if (combinedRoles.hasOwnProperty(role)) {
        combinedRoles[role].push(value);
      } else {
        combinedRoles[role] = [value];
      }
    });

    const result: Role[] = await Promise.all(
      Object.entries(combinedRoles).flatMap(async ([role, value]) => {
        const metadataDao = await this.roleMetadata.findRoleMetadata(role);
        const metadata = metadataDao ? daoToMetadata(metadataDao) : undefined;
        return Promise.resolve({
          memberReferences: value,
          name: role,
          metadata,
        });
      }),
    );

    const filteredResult = result.filter(role => {
      return role.metadata && matches(role.metadata, filter);
    });

    return filteredResult;
  }

  transformPolicyToArray(policy: RoleBasedPolicy): string[] {
    return [
      policy.entityReference!,
      policy.permission!,
      policy.policy!,
      policy.effect!,
    ];
  }

  transformRoleToArray(role: Role): string[][] {
    const roles: string[][] = [];
    for (const entity of role.memberReferences) {
      roles.push([entity, role.name]);
    }
    return roles;
  }

  transformMemberReferencesToLowercase(role: Role) {
    role.memberReferences = role.memberReferences.map(member =>
      member.toLocaleLowerCase('en-US'),
    );
  }

  getActionQueries(
    queryValue: string | string[] | ParsedQs | ParsedQs[] | undefined,
  ): PermissionAction[] | undefined {
    if (!queryValue) {
      return undefined;
    }
    if (Array.isArray(queryValue)) {
      const permissionNames: PermissionAction[] = [];
      for (const permissionQuery of queryValue) {
        if (
          typeof permissionQuery === 'string' &&
          isPermissionAction(permissionQuery)
        ) {
          permissionNames.push(permissionQuery);
        } else {
          throw new InputError(
            `Invalid permission action query value: ${permissionQuery}. Permission name should be string.`,
          );
        }
      }
      return permissionNames;
    }

    if (typeof queryValue === 'string' && isPermissionAction(queryValue)) {
      return [queryValue];
    }
    throw new InputError(
      `Invalid permission action query value: ${queryValue}. Permission name should be string.`,
    );
  }

  getFirstQuery(
    queryValue: string | string[] | ParsedQs | ParsedQs[] | undefined,
  ): string {
    if (!queryValue) {
      return '';
    }
    if (Array.isArray(queryValue)) {
      if (typeof queryValue[0] === 'string') {
        return queryValue[0].toString();
      }
      throw new InputError(`This api doesn't support nested query`);
    }

    if (typeof queryValue === 'string') {
      return queryValue;
    }
    throw new InputError(`This api doesn't support nested query`);
  }

  isPolicyFilterEnabled(request: Request): boolean {
    return (
      !!request.query.entityRef ||
      !!request.query.permission ||
      !!request.query.policy ||
      !!request.query.effect
    );
  }

  getPolicyArrayFromBody(body: unknown): RoleBasedPolicy[] {
    if (!Array.isArray(body)) {
      throw new InputError(`permission policy must be provided as an array`);
    }

    if (isEmpty(body)) {
      throw new InputError(`permission policy must be present`);
    }

    return body as RoleBasedPolicy[];
  }

  async processPolicies(
    policyArray: RoleBasedPolicy[],
    isOld?: boolean,
    errorMessage?: string,
    filter?: RBACFilters,
  ): Promise<string[][]> {
    const policies: string[][] = [];
    const uniqueItems = new Set<string>();
    for (const policy of policyArray) {
      let err = validatePolicy(policy);
      if (err) {
        throw new InputError(
          `Invalid ${errorMessage ?? 'policy'} definition. Cause: ${
            err.message
          }`,
        ); // 400
      }

      const metadata = await this.roleMetadata.findRoleMetadata(
        policy.entityReference!,
      );

      if (!metadata) {
        const { kind } = parseEntityRef(policy.entityReference!);
        if (kind === 'role') {
          throw new NotFoundError(
            `Corresponding role ${policy.entityReference} was not found`,
          );
        }
        throw new NotAllowedError(); // 403
      }
      if (!matches(daoToMetadata(metadata), filter)) {
        throw new NotAllowedError(); // 403
      }

      let action = errorMessage ? 'edit' : 'delete';
      action = isOld ? action : 'add';

      err = await validateSource('rest', metadata);
      if (err) {
        throw new NotAllowedError(
          `Unable to ${action} policy ${policy.entityReference},${policy.permission},${policy.policy},${policy.effect}: ${err.message}`,
        );
      }

      const transformedPolicy = this.transformPolicyToArray(policy);
      if (isOld && !(await this.enforcer.hasPolicy(...transformedPolicy))) {
        throw new NotFoundError(
          `Policy '${policyToString(transformedPolicy)}' not found`,
        ); // 404
      }

      if (!isOld && (await this.enforcer.hasPolicy(...transformedPolicy))) {
        throw new ConflictError(
          `Policy '${policyToString(
            transformedPolicy,
          )}' has been already stored`,
        ); // 409
      }

      // We want to ensure that there are not duplicate permission policies
      const rowString = JSON.stringify(transformedPolicy);
      if (uniqueItems.has(rowString)) {
        throw new ConflictError(
          `Duplicate polices found; ${policy.entityReference}, ${policy.permission}, ${policy.policy}, ${policy.effect} is a duplicate`,
        );
      } else {
        uniqueItems.add(rowString);
        policies.push(transformedPolicy);
      }
    }
    return policies;
  }

  nameSort(nameA: string, nameB: string): number {
    if (nameA.toLocaleUpperCase('en-US') < nameB.toLocaleUpperCase('en-US')) {
      return -1;
    }
    if (nameA.toLocaleUpperCase('en-US') > nameB.toLocaleUpperCase('en-US')) {
      return 1;
    }
    return 0;
  }
}
