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
import { GroupEntity } from '@backstage/catalog-model';
import {
  AllOfCriteria,
  AuthorizeResult,
  PermissionCondition,
} from '@backstage/plugin-permission-common';

import {
  PluginPermissionMetaData,
  RoleConditionalPolicyDecision,
} from '@backstage-community/plugin-rbac-common';

import { mockConditions } from '../__fixtures__/mockConditions';
import { mockPermissionPolicies } from '../__fixtures__/mockPermissionPolicies';
import { PluginsPermissionPoliciesData } from '../components/CreateRole/types';
import {
  getConditionalPermissionsData,
  getConditionsData,
  getConditionUpperCriteria,
  getMembers,
  getMembersFromGroup,
  getPermissions,
  getPermissionsData,
  getPluginInfo,
  getPoliciesData,
  getRoleOverviewPath,
} from './rbac-utils';

// Mock translation function for tests
const mockT = (key: string, params?: any) => {
  const messages: Record<string, string> = {
    'common.noMembers': 'No members',
    'common.users': 'users',
    'common.user': 'user',
    'common.groups': 'groups',
    'common.group': 'group',
    'common.use': 'Use',
  };
  let message = messages[key] || key;
  if (params) {
    for (const [paramKey, paramValue] of Object.entries(params)) {
      message = message.replace(
        new RegExp(`{{${paramKey}}}`, 'g'),
        String(paramValue),
      );
    }
  }
  return message;
};

const mockPolicies = [
  {
    entityReference: 'role:default/guests',
    permission: 'catalog.entity.read',
    policy: 'read',
    effect: 'deny',
  },
  {
    entityReference: 'role:default/guests',
    permission: 'catalog.entity.create',
    policy: 'use',
    effect: 'deny',
  },
  {
    entityReference: 'user:default/xyz',
    permission: 'policy.entity.read',
    policy: 'read',
    effect: 'allow',
  },
  {
    entityReference: 'user:default/xyz',
    permission: 'policy.entity.create',
    policy: 'create',
    effect: 'allow',
  },
  {
    entityReference: 'user:default/xyz',
    permission: 'policy.entity.delete',
    policy: 'delete',
    effect: 'allow',
  },
  {
    entityReference: 'user:default/xyz',
    permission: 'catalog.entity.read',
    policy: 'read',
    effect: 'allow',
  },
  {
    entityReference: 'user:default/xyz',
    permission: 'catalog.entity.create',
    policy: 'use',
    effect: 'allow',
  },
];

describe('rbac utils', () => {
  it('should list associated allowed permissions for a role', () => {
    expect(getPermissions('role:default/guests', mockPolicies)).toBe(0);
    expect(getPermissions('user:default/xyz', mockPolicies)).toBe(5);
  });

  it('should return number of users and groups in member references', () => {
    expect(
      getMembers(['user:default/xyz', 'group:default/admins'], mockT as any),
    ).toBe('1 group, 1 user');

    expect(
      getMembers(
        ['user:default/xyz', 'group:default/admins', 'user:default/alice'],
        mockT as any,
      ),
    ).toBe('1 group, 2 users');

    expect(getMembers(['user:default/xyz'], mockT as any)).toBe('1 user');

    expect(getMembers(['group:default/xyz'], mockT as any)).toBe('1 group');

    expect(getMembers([], mockT as any)).toBe('No members');
  });

  it('should return number of members in a group', () => {
    let resource: GroupEntity = {
      metadata: {
        namespace: 'default',
        annotations: {},
        name: 'team-b',
        description: 'Team B',
      },
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Group',
      spec: {
        type: 'team',
        profile: {},
        parent: 'backstage',
        children: [],
      },
      relations: [
        {
          type: 'childOf',
          targetRef: 'group:default/backstage',
        },
        {
          type: 'hasMember',
          targetRef: 'user:default/amelia.park',
        },
        {
          type: 'hasMember',
          targetRef: 'user:default/colette.brock',
        },
        {
          type: 'hasMember',
          targetRef: 'user:default/jenny.doe',
        },
        {
          type: 'hasMember',
          targetRef: 'user:default/jonathon.page',
        },
        {
          type: 'hasMember',
          targetRef: 'user:default/justine.barrow',
        },
      ],
    };
    expect(getMembersFromGroup(resource)).toBe(5);

    resource = {
      metadata: {
        namespace: 'default',
        annotations: {},
        name: 'team-b',
        description: 'Team B',
      },
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Group',
      spec: {
        type: 'team',
        profile: {},
        parent: 'backstage',
        children: [],
      },
      relations: [
        {
          type: 'childOf',
          targetRef: 'group:default/backstage',
        },
      ],
    };

    expect(getMembersFromGroup(resource)).toBe(0);
  });

  it('should return plugin-id of the policy and return null if no pluginId exists', () => {
    expect(
      getPluginInfo(mockPermissionPolicies, {
        permission: 'catalog.entity.read',
        policy: 'read',
      })?.pluginId,
    ).toBe('catalog');
    expect(
      getPluginInfo(mockPermissionPolicies, {
        permission: 'scaffolder.template.read',
        policy: 'read',
      })?.pluginId,
    ).toBe('scaffolder');
    const mockPermissionPoliciesWithoutPluginId = [
      { ...mockPermissionPolicies[0], pluginId: undefined },
    ] as any as PluginPermissionMetaData[];
    expect(
      getPluginInfo(mockPermissionPoliciesWithoutPluginId, {
        permission: 'scaffolder.template.read',
        policy: 'read',
      }),
    ).toBe(null);
  });

  it('should return if the permission is resourced', () => {
    expect(
      getPluginInfo(mockPermissionPolicies, {
        permission: 'catalog.entity.read',
        policy: 'read',
      })?.isResourced,
    ).toBe(true);
    expect(
      getPluginInfo(mockPermissionPolicies, {
        permission: 'scaffolder.template.read',
        policy: 'read',
      })?.isResourced,
    ).toBe(true);
  });

  it('should return the permissions data', () => {
    const data = getPermissionsData(
      mockPolicies,
      mockPermissionPolicies,
      mockT as any,
    );
    expect(data[0]).toEqual({
      permission: 'policy.entity.read',
      plugin: 'permission',
      policies: [
        {
          effect: 'allow',
          policy: 'Read',
        },
      ],
      policyString: ['Read'],
      isResourced: true,
      resourceType: 'policy-entity',
      usingResourceType: false,
    });
  });
});

describe('getRoleOverviewPath', () => {
  it('builds the role path and degrades to the RBAC page for a malformed reference', () => {
    expect(getRoleOverviewPath('role:default/dev')).toBe(
      '../roles/role/default/dev',
    );
    // getShortRoleName degrades on a malformed ref instead of throwing; the
    // overview path must not crash the same render either
    expect(getRoleOverviewPath('not a ref')).toBe('');
  });
});

describe('getConditionUpperCriteria', () => {
  it('should return the upper criteria', () => {
    const conditions = mockConditions[1].conditions;

    const result = getConditionUpperCriteria(conditions);

    expect(result).toEqual('allOf');
  });

  it('should return undefined if no upper criteria is found', () => {
    const conditions = mockConditions[0].conditions;

    const result = getConditionUpperCriteria(conditions);

    expect(result).toBeUndefined();
  });
});

describe('getConditionsData', () => {
  it('should return conditions data correctly for simple condition', () => {
    const conditions = mockConditions[0].conditions;

    const result = getConditionsData(conditions);

    expect(result).toEqual({
      condition: {
        rule: 'HAS_ANNOTATION',
        resourceType: 'catalog-entity',
        params: { annotation: 'temp' },
      },
    });
  });

  it('should return conditions data correctly for any upper criteria', () => {
    const conditions = mockConditions[1].conditions;

    const result = getConditionsData(conditions);

    expect(result).toEqual({
      allOf: [
        {
          rule: 'HAS_LABEL',
          resourceType: 'catalog-entity',
          params: { label: 'temp' },
        },
        {
          rule: 'HAS_METADATA',
          resourceType: 'catalog-entity',
          params: { key: 'status' },
        },
      ],
    });
  });

  it('should return nested conditions if nested condition exists', () => {
    const conditions = {
      allOf: [mockConditions[1].conditions, mockConditions[0].conditions],
    } as AllOfCriteria<PermissionCondition>;

    const result = getConditionsData(conditions);
    const expectedResult = {
      allOf: [
        {
          allOf: [
            {
              params: { label: 'temp' },
              resourceType: 'catalog-entity',
              rule: 'HAS_LABEL',
            },
            {
              params: { key: 'status' },
              resourceType: 'catalog-entity',
              rule: 'HAS_METADATA',
            },
          ],
        },
        {
          params: { annotation: 'temp' },
          resourceType: 'catalog-entity',
          rule: 'HAS_ANNOTATION',
        },
      ],
    };

    expect(result).toEqual(expectedResult);
  });
});

describe('getPoliciesData', () => {
  it('should return policies data correctly', () => {
    const allowedPermissions = ['read', 'update'];
    const policies = ['read', 'update', 'delete'];

    const result = getPoliciesData(allowedPermissions, policies);

    expect(result).toEqual([
      { policy: 'read', effect: 'allow' },
      { policy: 'update', effect: 'allow' },
      { policy: 'delete', effect: 'deny' },
    ]);
  });

  it('should return empty array if no policies provided', () => {
    const allowedPermissions = ['read', 'write'];
    const policies: string[] = [];

    const result = getPoliciesData(allowedPermissions, policies);

    expect(result).toEqual([]);
  });

  it('should return all policies as deny if no allowed permissions provided', () => {
    const allowedPermissions: string[] = [];
    const policies = ['read', 'update', 'delete'];

    const result = getPoliciesData(allowedPermissions, policies);

    expect(result).toEqual([
      { policy: 'read', effect: 'deny' },
      { policy: 'update', effect: 'deny' },
      { policy: 'delete', effect: 'deny' },
    ]);
  });
});

describe('getConditionalPermissionsData', () => {
  it('should return conditional permissions data correctly', () => {
    const conditionalPermissions = [mockConditions[0]];
    const permissionPolicies = {
      plugins: ['catalog'],
      pluginsPermissions: {
        ['catalog']: {
          permissions: ['catalog.entity.read'],
          policies: {
            ['catalog.entity.read']: {
              policies: ['Read'],
              isResourced: true,
              resourceType: 'catalog-entity',
            },
          },
        },
      },
    };

    const result = getConditionalPermissionsData(
      conditionalPermissions,
      permissionPolicies,
      mockPermissionPolicies,
    );

    expect(result).toEqual([
      {
        plugin: 'catalog',
        permission: 'catalog.entity.read',
        isResourced: true,
        resourceType: 'catalog-entity',
        policies: [{ policy: 'Read', effect: 'allow' }],
        policyString: 'Read',
        conditions: {
          condition: {
            rule: 'HAS_ANNOTATION',
            resourceType: 'catalog-entity',
            params: { annotation: 'temp' },
          },
        },
        id: 1,
      },
    ]);
  });

  it('skips conditions whose plugin has no permission metadata', () => {
    const result = getConditionalPermissionsData(
      [mockConditions[0]],
      { plugins: [], pluginsPermissions: {} },
      [],
    );

    expect(result).toEqual([]);
  });

  it('should return empty array if no conditional permissions provided', () => {
    const conditionalPermissions: RoleConditionalPolicyDecision[] = [];
    const permissionPolicies = {
      plugins: ['catalog'],
      pluginsPermissions: {
        ['catalog']: {
          permissions: ['catalog-entity'],
          policies: {
            ['catalog-entity']: {
              policies: ['read', 'update', 'delete'],
              isResourced: true,
            },
          },
        },
      },
    };

    const result = getConditionalPermissionsData(
      conditionalPermissions,
      permissionPolicies,
      mockPermissionPolicies,
    );

    expect(result).toEqual([]);
  });

  it('should return nested conditional permission with nested upper criteria', () => {
    const conditionalPermissions = [
      {
        id: 1,
        pluginId: 'catalog',
        result: AuthorizeResult.CONDITIONAL,
        resourceType: 'catalog-entity',
        permissionMapping: ['read'],
        conditions: {
          allOf: [mockConditions[1].conditions, mockConditions[0].conditions],
        } as AllOfCriteria<PermissionCondition>,
      },
    ] as RoleConditionalPolicyDecision[];

    const permissionPolicies = {
      plugins: ['catalog'],
      pluginsPermissions: {
        ['catalog']: {
          permissions: ['catalog.entity.read'],
          policies: {
            ['catalog.entity.read']: {
              policies: ['read'],
              isResourced: true,
              resourceType: 'catalog-entity',
            },
          },
        },
      },
    };
    const result = getConditionalPermissionsData(
      conditionalPermissions,
      permissionPolicies,
      mockPermissionPolicies,
    );

    const expectedResultConditions = {
      allOf: [
        {
          allOf: [
            {
              params: {
                label: 'temp',
              },
              resourceType: 'catalog-entity',
              rule: 'HAS_LABEL',
            },
            {
              params: {
                key: 'status',
              },
              resourceType: 'catalog-entity',
              rule: 'HAS_METADATA',
            },
          ],
        },
        {
          params: {
            annotation: 'temp',
          },
          resourceType: 'catalog-entity',
          rule: 'HAS_ANNOTATION',
        },
      ],
    };

    expect(result[0].conditions?.allOf).toHaveLength(2);

    const allOfConditions = result[0].conditions?.allOf || [];
    expect(allOfConditions[0]).toHaveProperty('allOf');
    expect(allOfConditions[1]).toHaveProperty('params');
    expect(result[0].conditions).toEqual(expectedResultConditions);
  });

  it('should match named permission by both name and action', () => {
    const scaffolderPermissionPolicies: PluginPermissionMetaData[] = [
      {
        pluginId: 'scaffolder',
        policies: [
          {
            resourceType: 'scaffolder-template',
            name: 'scaffolder.template.parameter.read',
            policy: 'read',
          },
          {
            resourceType: 'scaffolder-template',
            name: 'scaffolder.template.step.read',
            policy: 'read',
          },
        ],
      },
    ];
    const conditionalPermissions: RoleConditionalPolicyDecision[] = [
      {
        id: 1,
        pluginId: 'scaffolder',
        result: AuthorizeResult.CONDITIONAL,
        resourceType: 'scaffolder-template',
        roleEntityRef: 'role:default/test',
        permissionMapping: [
          { name: 'scaffolder.template.parameter.read', action: 'read' },
        ],
        conditions: {
          rule: 'HAS_TAG',
          resourceType: 'scaffolder-template',
          params: { tag: 'secret' },
        },
      },
    ];
    const permissionPolicies: PluginsPermissionPoliciesData = {
      plugins: ['scaffolder'],
      pluginsPermissions: {
        scaffolder: {
          permissions: [
            'scaffolder.template.parameter.read',
            'scaffolder.template.step.read',
          ],
          policies: {
            'scaffolder.template.parameter.read': {
              policies: ['Read'],
              isResourced: true,
              resourceType: 'scaffolder-template',
            },
            'scaffolder.template.step.read': {
              policies: ['Read'],
              isResourced: true,
              resourceType: 'scaffolder-template',
            },
          },
        },
      },
    };

    const result = getConditionalPermissionsData(
      conditionalPermissions,
      permissionPolicies,
      scaffolderPermissionPolicies,
    );

    expect(result).toHaveLength(1);
    expect(result[0].permission).toBe('scaffolder.template.parameter.read');
    expect(result[0].plugin).toBe('scaffolder');
  });

  it('should match broad permission mapping to all permissions with that action', () => {
    const scaffolderPermissionPolicies: PluginPermissionMetaData[] = [
      {
        pluginId: 'scaffolder',
        policies: [
          {
            resourceType: 'scaffolder-template',
            name: 'scaffolder.template.parameter.read',
            policy: 'read',
          },
          {
            resourceType: 'scaffolder-template',
            name: 'scaffolder.template.step.read',
            policy: 'read',
          },
        ],
      },
    ];
    const conditionalPermissions: RoleConditionalPolicyDecision[] = [
      {
        id: 1,
        pluginId: 'scaffolder',
        result: AuthorizeResult.CONDITIONAL,
        resourceType: 'scaffolder-template',
        roleEntityRef: 'role:default/test',
        permissionMapping: ['read'],
        conditions: {
          rule: 'HAS_TAG',
          resourceType: 'scaffolder-template',
          params: { tag: 'secret' },
        },
      },
    ];
    const permissionPolicies: PluginsPermissionPoliciesData = {
      plugins: ['scaffolder'],
      pluginsPermissions: {
        scaffolder: {
          permissions: [
            'scaffolder.template.parameter.read',
            'scaffolder.template.step.read',
          ],
          policies: {
            'scaffolder.template.parameter.read': {
              policies: ['Read'],
              isResourced: true,
              resourceType: 'scaffolder-template',
            },
            'scaffolder.template.step.read': {
              policies: ['Read'],
              isResourced: true,
              resourceType: 'scaffolder-template',
            },
          },
        },
      },
    };

    const result = getConditionalPermissionsData(
      conditionalPermissions,
      permissionPolicies,
      scaffolderPermissionPolicies,
    );

    expect(result).toHaveLength(2);
    const permissions = result.map(r => r.permission);
    expect(permissions).toContain('scaffolder.template.parameter.read');
    expect(permissions).toContain('scaffolder.template.step.read');
  });
});
