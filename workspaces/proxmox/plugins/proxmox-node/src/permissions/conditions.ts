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

import { createConditionExports } from '@backstage/plugin-permission-node';
import { proxmoxPermissionResourceRef } from './resource';
import { proxmoxPermissionRules } from './rules';

const { conditions, createConditionalDecision } = createConditionExports({
  resourceRef: proxmoxPermissionResourceRef,
  rules: proxmoxPermissionRules,
});

/**
 * The conditions a permission policy can answer a Proxmox permission with,
 * one for each rule.
 *
 * @example
 * ```ts
 * proxmoxConditions.isInPool({ pools: ['team-a'] })
 * ```
 *
 * @public
 */
export const proxmoxConditions = conditions;

/**
 * Builds the conditional decision of a permission policy for a Proxmox
 * permission.
 *
 * @example
 * ```ts
 * if (isResourcePermission(request.permission, PROXMOX_RESOURCE_TYPE)) {
 *   return createProxmoxConditionalDecision(request.permission, {
 *     anyOf: [
 *       proxmoxConditions.isInPool({ pools: ['team-a'] }),
 *       proxmoxConditions.isKind({ kinds: ['instance', 'node'] }),
 *     ],
 *   });
 * }
 * ```
 *
 * @public
 */
export const createProxmoxConditionalDecision = createConditionalDecision;
