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
import { JsonObject } from '@backstage/types';

export interface Config {
  permission: {
    rbac: {
      'policies-csv-file'?: string;
      /**
       * The path to the yaml file containing the conditional policies
       * @visibility frontend
       */
      conditionalPoliciesFile?: string;
      /**
       * Allow for reloading of the CSV and conditional policies files.
       * @visibility frontend
       */
      policyFileReload?: boolean;
      /**
       * Optional configuration for admins
       * @visibility frontend
       */
      admin?: {
        /**
         * The list of users and / or groups with admin access
         * @visibility frontend
         */
        users?: Array<{
          /**
           * @visibility frontend
           */
          name: string;
        }>;
        /**
         * The list of super users that will have allow all access, should be a list of only users
         * @visibility frontend
         */
        superUsers?: Array<{
          /**
           * @visibility frontend
           */
          name: string;
        }>;
      };
      /**
       * An optional list of plugin IDs.
       * The RBAC plugin will handle access control for plugins included in this list.
       */
      pluginsWithPermission?: string[];
      /**
       * An optional value that limits the depth when building the hierarchy group graph
       * @visibility frontend
       */
      maxDepth?: number;
      /**
       * An optional value that controls evaluation order between basic permission policy and conditional policy for permissions.
       * - Default: "conditional"
       * - "basic": prefer permission policy first
       * - "conditional": prefer conditional policies first
       * @visibility frontend
       */
      policyDecisionPrecedence?: 'basic' | 'conditional';
      /**
       * When enabled, group-to-role bindings are also evaluated using ownership
       * entity refs from the sign-in token, not only catalog memberOf relations.
       * Defaults to false.
       */
      useOwnershipEntityRefs?: boolean;
      /**
       * Configuration for assigning a default role with permissions
       * to all authenticated users.
       */
      defaultPermissions?: {
        /**
         * The default role to assign to all authenticated users.
         */
        defaultRole: string;
        /**
         * The list of baseline basic permissions assigned to the default role.
         * At least one entry in `basicPermissions` or `conditionalPermissions` is required.
         */
        basicPermissions?: Array<{
          /**
           * Permission name or resource type, for example `catalog.entity.read` or `catalog-entity`.
           */
          permission: string;
          /**
           * Action for the permission. Defaults to `use` when omitted.
           */
          action: 'create' | 'read' | 'update' | 'delete' | 'use';
        }>;
        /**
         * Conditional permission policies assigned to the default role.
         * Each entry is validated at startup.
         * At least one entry in `basicPermissions` or `conditionalPermissions` is required.
         */
        conditionalPermissions?: Array<{
          /**
           * ID of the plugin that provides the conditional rules, for example `catalog`.
           */
          pluginId: string;
          /**
           * Resource type the conditions apply to, for example `catalog-entity`.
           */
          resourceType: string;
          /**
           * Permission actions the conditions apply to. Use either a list of actions,
           * for example `[read]`, or a list of named permissions with their action,
           * for example `[{ name: catalog.entity.read, action: read }]`. The two forms cannot be mixed.
           */
          permissionMapping:
            | Array<'create' | 'read' | 'update' | 'delete' | 'use'>
            | Array<{
                /**
                 * Permission name, for example `catalog.entity.read`.
                 */
                name: string;
                /**
                 * Action of the named permission.
                 */
                action: 'create' | 'read' | 'update' | 'delete' | 'use';
              }>;
          /**
           * Condition to apply: a single rule with `rule`, `resourceType` and `params`,
           * or rules combined with the `allOf`, `anyOf` and `not` criteria.
           */
          conditions: JsonObject;
        }>;
      };
      /**
       * Optional validation tuning for conditional policies.
       */
      validation?: {
        /**
         * Limits for conditional policy payload shape and nesting.
         */
        conditionalPolicies?: {
          /**
           * Maximum nesting depth for conditional criteria trees.
           */
          maxConditionDepth?: number;
          /**
           * Maximum total number of criteria nodes in a condition tree.
           */
          maxConditionNodeCount?: number;
          /**
           * Maximum number of items in `allOf`/`anyOf` criteria arrays.
           */
          maxCriteriaItems?: number;
        };
        /**
         * Limits for YAML-based conditional policy file ingestion.
         */
        conditionalPoliciesFile?: {
          /**
           * Maximum size in bytes for the conditional policies YAML file.
           */
          maxBytes?: number;
          /**
           * Maximum number of YAML documents allowed in the conditional file.
           */
          maxDocuments?: number;
        };
      };
    };
  };
}
