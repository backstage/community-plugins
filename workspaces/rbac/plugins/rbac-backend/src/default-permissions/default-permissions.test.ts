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
import { mockServices } from '@backstage/backend-test-utils';
import { InputError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';

import { EnforcerDelegate } from '../service/enforcer-delegate';
import {
  DefaultPermissionsReader,
  DefaultPermissionsSyncher,
  buildDefaultRoleMetadata,
} from './default-permissions';

const mockValidateEntityReference = jest.fn();
jest.mock('../validation/policies-validation', () => {
  const actual = jest.requireActual('../validation/policies-validation');
  return {
    ...actual,
    validateEntityReference: (...args: any[]) =>
      mockValidateEntityReference(...args),
  };
});

describe('DefaultPermissionsReader', () => {
  beforeEach(() => {
    mockValidateEntityReference.mockReturnValue(undefined);
  });

  afterEach(() => {
    mockValidateEntityReference.mockClear();
  });

  describe('readRole', () => {
    it('returns undefined when no defaultPermissions config', () => {
      const config = mockServices.rootConfig({ data: {} });
      const reader = new DefaultPermissionsReader(config);
      expect(reader.readRole()).toBeUndefined();
    });

    it('throws when defaultRole is not set but defaultPermissions section exists', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {},
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(() => reader.readRole()).toThrow(InputError);
      expect(() => reader.readRole()).toThrow(
        'Default role is mandatory for defaultPermissions configuration. Please set a valid default role in the configuration.',
      );
    });

    it('returns role when defaultRole is set', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/catalog-reader',
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(reader.readRole()).toBe('role:default/catalog-reader');
    });

    it('throws when defaultRole is empty or missing in defaultPermissions section', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: '',
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      // Either config layer or readRole throws when defaultRole is empty/missing
      expect(() => reader.readRole()).toThrow();
    });

    it('should validate role using validateEntityReference with role=true', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/catalog-reader',
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      reader.readRole();

      expect(mockValidateEntityReference).toHaveBeenCalledWith(
        'role:default/catalog-reader',
        true,
      );
    });

    it('throws when validateEntityReference returns an error', () => {
      const mockError = new Error('Invalid role format');
      mockValidateEntityReference.mockReturnValue(mockError);

      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'invalid-role',
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(() => reader.readRole()).toThrow(InputError);
      expect(() => reader.readRole()).toThrow(
        "Invalid default role 'invalid-role': Invalid role format",
      );
    });
  });

  describe('readPolicies', () => {
    it('returns empty array when no defaultPermissions config', () => {
      const config = mockServices.rootConfig({ data: {} });
      const reader = new DefaultPermissionsReader(config);
      expect(reader.readPolicies()).toEqual([]);
    });

    it('throws when defaultRole is set but basicPermissions is missing', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/catalog-reader',
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(() => reader.readPolicies()).toThrow(InputError);
      expect(() => reader.readPolicies()).toThrow(
        "The default role 'role:default/catalog-reader' requires at least one entry in permission.rbac.defaultPermissions.basicPermissions.",
      );
    });

    it('throws when defaultRole is set but basicPermissions is empty array', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/catalog-reader',
                basicPermissions: [],
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(() => reader.readPolicies()).toThrow(InputError);
      expect(() => reader.readPolicies()).toThrow(
        "The default role 'role:default/catalog-reader' requires at least one entry in permission.rbac.defaultPermissions.basicPermissions.",
      );
    });

    it('returns policies with default action and effect', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/catalog-reader',
                basicPermissions: [
                  {
                    permission: 'catalog.entity.read',
                  },
                ],
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(reader.readPolicies()).toEqual([
        {
          entityReference: 'role:default/catalog-reader',
          permission: 'catalog.entity.read',
          policy: 'use',
          effect: 'allow',
        },
      ]);
    });

    it('returns policies with custom action (effect is always allow)', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/guest',
                basicPermissions: [
                  {
                    permission: 'catalog.entity.read',
                    action: 'read',
                  },
                  {
                    permission: 'catalog.entity.delete',
                    action: 'delete',
                  },
                ],
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(reader.readPolicies()).toEqual([
        {
          entityReference: 'role:default/guest',
          permission: 'catalog.entity.read',
          policy: 'read',
          effect: 'allow',
        },
        {
          entityReference: 'role:default/guest',
          permission: 'catalog.entity.delete',
          policy: 'delete',
          effect: 'allow',
        },
      ]);
    });

    it('throws when action is invalid', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/guest',
                basicPermissions: [
                  {
                    permission: 'catalog.entity.read',
                    action: 'invalid-action',
                  },
                ],
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(() => reader.readPolicies()).toThrow(InputError);
      expect(() => reader.readPolicies()).toThrow(
        "Invalid action 'invalid-action' for permission 'catalog.entity.read'.",
      );
    });

    it('throws when default permission is invalid for policy storage', () => {
      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/guest',
                basicPermissions: [
                  {
                    permission: 'catalog-entity"fuzz',
                    action: 'read',
                  },
                ],
              },
            },
          },
        },
      });
      const reader = new DefaultPermissionsReader(config);
      expect(() => reader.readPolicies()).toThrow(InputError);
      expect(() => reader.readPolicies()).toThrow(
        `Invalid default permission policy for role 'role:default/guest': 'permission' contains double quotes (") which are not supported by the RBAC policy persistence format.`,
      );
    });
  });

  describe('readConditionalPolicies', () => {
    const hasSpecCondition = {
      pluginId: 'catalog',
      resourceType: 'catalog-entity',
      permissionMapping: ['read'],
      conditions: {
        rule: 'HAS_SPEC',
        resourceType: 'catalog-entity',
        params: { key: 'lifecycle', value: 'production' },
      },
    };

    function createConfig(
      conditionalPermissions: object[],
      validation?: object,
    ) {
      return mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/default-permissions',
                basicPermissions: [{ permission: 'catalog.entity.read' }],
                conditionalPermissions,
              },
              ...(validation ? { validation } : {}),
            },
          },
        },
      });
    }

    it('returns an empty array when conditional permissions are not configured', () => {
      const noDefaultPermissions = mockServices.rootConfig({ data: {} });
      expect(
        new DefaultPermissionsReader(
          noDefaultPermissions,
        ).readConditionalPolicies(),
      ).toEqual([]);

      const noConditionalPermissions = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/default-permissions',
                basicPermissions: [{ permission: 'catalog.entity.read' }],
              },
            },
          },
        },
      });
      expect(
        new DefaultPermissionsReader(
          noConditionalPermissions,
        ).readConditionalPolicies(),
      ).toEqual([]);
    });

    it('returns conditional policies for the default role', () => {
      const nestedCondition = {
        pluginId: 'catalog',
        resourceType: 'catalog-entity',
        permissionMapping: [
          { name: 'catalog.entity.delete', action: 'delete' },
        ],
        conditions: {
          anyOf: [
            {
              rule: 'IS_ENTITY_OWNER',
              resourceType: 'catalog-entity',
              params: { claims: ['$currentUser'] },
            },
            {
              not: {
                rule: 'IS_ENTITY_KIND',
                resourceType: 'catalog-entity',
                params: { kinds: ['Group'] },
              },
            },
          ],
        },
      };
      const reader = new DefaultPermissionsReader(
        createConfig([
          {
            ...hasSpecCondition,
            // The role and result always come from the reader, not from config.
            roleEntityRef: 'role:default/admin',
            result: 'ALLOW',
          },
          nestedCondition,
        ]),
      );

      expect(reader.readConditionalPolicies()).toEqual([
        {
          ...hasSpecCondition,
          result: AuthorizeResult.CONDITIONAL,
          roleEntityRef: 'role:default/default-permissions',
        },
        {
          ...nestedCondition,
          result: AuthorizeResult.CONDITIONAL,
          roleEntityRef: 'role:default/default-permissions',
        },
      ]);
    });

    it.each([
      {
        name: 'pluginId is missing',
        entry: { ...hasSpecCondition, pluginId: undefined },
        message: `'pluginId' must be specified in the role condition`,
      },
      {
        name: 'resourceType is missing',
        entry: { ...hasSpecCondition, resourceType: undefined },
        message: `'resourceType' must be specified in the role condition`,
      },
      {
        name: 'permissionMapping is empty',
        entry: { ...hasSpecCondition, permissionMapping: [] },
        message: `'permissionMapping' must be non empty array in the role condition`,
      },
      {
        name: 'permissionMapping mixes actions and named permissions',
        entry: {
          ...hasSpecCondition,
          permissionMapping: [
            'read',
            { name: 'catalog.entity.read', action: 'read' },
          ],
        },
        message: `'permissionMapping' must be either all action strings or all {name, action} objects, not a mix`,
      },
      {
        name: 'conditions are missing',
        entry: { ...hasSpecCondition, conditions: undefined },
        message: `'conditions' must be specified in the role condition`,
      },
    ])('throws when $name', ({ entry, message }) => {
      const reader = new DefaultPermissionsReader(
        createConfig([hasSpecCondition, entry]),
      );

      expect(() => reader.readConditionalPolicies()).toThrow(InputError);
      expect(() => reader.readConditionalPolicies()).toThrow(
        `Invalid default conditional permission at index 1 for role 'role:default/default-permissions': ${message}`,
      );
    });

    it('applies condition validation limits from config', () => {
      const reader = new DefaultPermissionsReader(
        createConfig(
          [
            {
              ...hasSpecCondition,
              conditions: { not: hasSpecCondition.conditions },
            },
          ],
          { conditionalPolicies: { maxConditionDepth: 1 } },
        ),
      );

      expect(() => reader.readConditionalPolicies()).toThrow(
        `Invalid default conditional permission at index 0 for role 'role:default/default-permissions': Conditional criteria depth exceeds maximum of 1`,
      );
    });

    it('throws the limit error unwrapped when a condition validation limit is invalid', () => {
      const reader = new DefaultPermissionsReader(
        createConfig([hasSpecCondition], {
          conditionalPolicies: { maxConditionDepth: 0 },
        }),
      );

      expect(() => reader.readConditionalPolicies()).toThrow(InputError);
      expect(() => reader.readConditionalPolicies()).toThrow(
        new InputError(
          `'maxConditionDepth' must be a positive integer for conditional policy validation`,
        ),
      );
    });
  });
});

describe('DefaultPermissionsSyncher', () => {
  function createRoleMetadataStorageMock() {
    return {
      getDefaultRole: jest.fn().mockResolvedValue(undefined),
      syncDefaultRoleMetadata: jest.fn().mockResolvedValue(undefined),
      removeRoleMetadata: jest.fn().mockResolvedValue(undefined),
      filterRoleMetadata: jest.fn(),
      filterForOwnerRoleMetadata: jest.fn(),
      findRoleMetadata: jest.fn(),
      createRoleMetadata: jest.fn(),
      updateRoleMetadata: jest.fn(),
      getCachedDefaultRoleMetadata: jest.fn(),
    };
  }

  function createEnforcerMock() {
    return {
      getFilteredPolicy: jest.fn().mockResolvedValue([]),
      removePolicies: jest.fn().mockResolvedValue(undefined),
      addPolicies: jest.fn().mockResolvedValue(undefined),
    };
  }

  it('returns early when no roleEntityRef and no previous default role', async () => {
    const config = mockServices.rootConfig({ data: {} });
    const reader = new DefaultPermissionsReader(config);
    const storage = createRoleMetadataStorageMock();
    const enforcer = createEnforcerMock();

    const syncher = new DefaultPermissionsSyncher(
      storage,
      enforcer as unknown as EnforcerDelegate,
      reader,
    );
    await syncher.sync();

    expect(storage.getDefaultRole).toHaveBeenCalled();
    expect(storage.syncDefaultRoleMetadata).not.toHaveBeenCalled();
    expect(storage.removeRoleMetadata).not.toHaveBeenCalled();
    expect(enforcer.getFilteredPolicy).not.toHaveBeenCalled();
  });

  it('removes previous default role when no roleEntityRef but prevDefRole exists', async () => {
    const config = mockServices.rootConfig({ data: {} });
    const reader = new DefaultPermissionsReader(config);
    const storage = createRoleMetadataStorageMock();
    storage.getDefaultRole.mockResolvedValue({
      roleEntityRef: 'role:default/old-default',
      source: 'configuration',
      modifiedBy: 'config',
    });
    const enforcer = createEnforcerMock();
    enforcer.getFilteredPolicy.mockResolvedValue([
      ['role:default/old-default', 'catalog.entity.read', 'read', 'allow'],
    ]);

    const syncher = new DefaultPermissionsSyncher(
      storage,
      enforcer as unknown as EnforcerDelegate,
      reader,
    );
    await syncher.sync();

    expect(enforcer.removePolicies).toHaveBeenCalledWith([
      ['role:default/old-default', 'catalog.entity.read', 'read', 'allow'],
    ]);
    expect(storage.removeRoleMetadata).toHaveBeenCalledWith(
      'role:default/old-default',
    );
    expect(storage.syncDefaultRoleMetadata).not.toHaveBeenCalled();
  });

  it('syncs metadata and policies when roleEntityRef is set and no prevDefRole', async () => {
    const config = mockServices.rootConfig({
      data: {
        permission: {
          rbac: {
            defaultPermissions: {
              defaultRole: 'role:default/catalog-reader',
              basicPermissions: [
                { permission: 'catalog.entity.read', action: 'read' },
              ],
            },
          },
        },
      },
    });
    const reader = new DefaultPermissionsReader(config);
    const storage = createRoleMetadataStorageMock();
    const enforcer = createEnforcerMock();

    const syncher = new DefaultPermissionsSyncher(
      storage,
      enforcer as unknown as EnforcerDelegate,
      reader,
    );
    await syncher.sync();

    expect(storage.syncDefaultRoleMetadata).toHaveBeenCalledWith(
      'role:default/catalog-reader',
    );
    expect(enforcer.getFilteredPolicy).toHaveBeenCalled();
    expect(enforcer.addPolicies).toHaveBeenCalled();
  });

  it('throws when prevDefRole has incompatible source', async () => {
    const config = mockServices.rootConfig({ data: {} });
    const reader = new DefaultPermissionsReader(config);
    const storage = createRoleMetadataStorageMock();
    storage.getDefaultRole.mockResolvedValue({
      roleEntityRef: 'role:default/csv-role',
      source: 'csv-file',
      modifiedBy: 'file',
    });
    const enforcer = createEnforcerMock();

    const syncher = new DefaultPermissionsSyncher(
      storage,
      enforcer as unknown as EnforcerDelegate,
      reader,
    );
    await expect(syncher.sync()).rejects.toThrow(
      'Detected previous default role with incompatible source:',
    );
  });

  it('throws before syncing when conditional permissions are invalid', async () => {
    const config = mockServices.rootConfig({
      data: {
        permission: {
          rbac: {
            defaultPermissions: {
              defaultRole: 'role:default/catalog-reader',
              basicPermissions: [
                { permission: 'catalog.entity.read', action: 'read' },
              ],
              conditionalPermissions: [
                {
                  resourceType: 'catalog-entity',
                  permissionMapping: ['read'],
                  conditions: {
                    rule: 'HAS_SPEC',
                    resourceType: 'catalog-entity',
                    params: { key: 'lifecycle' },
                  },
                },
              ],
            },
          },
        },
      },
    });
    const reader = new DefaultPermissionsReader(config);
    const storage = createRoleMetadataStorageMock();
    const enforcer = createEnforcerMock();

    const syncher = new DefaultPermissionsSyncher(
      storage,
      enforcer as unknown as EnforcerDelegate,
      reader,
    );
    await expect(syncher.sync()).rejects.toThrow(
      `Invalid default conditional permission at index 0 for role 'role:default/catalog-reader': 'pluginId' must be specified in the role condition`,
    );
    expect(storage.syncDefaultRoleMetadata).not.toHaveBeenCalled();
    expect(enforcer.addPolicies).not.toHaveBeenCalled();
  });

  describe('sync - role name changes', () => {
    it('should clean up old role permissions when role name changes', async () => {
      const storage = createRoleMetadataStorageMock();
      storage.getDefaultRole = jest.fn().mockResolvedValue({
        roleEntityRef: 'role:default/old-role',
        source: 'configuration',
        isDefault: true,
      });

      const enforcer = createEnforcerMock();
      enforcer.getFilteredPolicy = jest.fn().mockResolvedValue([
        ['role:default/old-role', 'catalog-entity', 'read', 'allow'],
        ['role:default/old-role', 'catalog.entity.create', 'use', 'allow'],
      ]);

      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/new-role',
                basicPermissions: [
                  { permission: 'catalog-entity', action: 'read' },
                ],
              },
            },
          },
        },
      });

      const reader = new DefaultPermissionsReader(config);
      const syncher = new DefaultPermissionsSyncher(
        storage as any,
        enforcer as any,
        reader,
      );

      await syncher.sync();

      // Should remove old role's permissions
      expect(enforcer.getFilteredPolicy).toHaveBeenCalledWith(
        0,
        'role:default/old-role',
      );
      expect(enforcer.removePolicies).toHaveBeenCalledWith([
        ['role:default/old-role', 'catalog-entity', 'read', 'allow'],
        ['role:default/old-role', 'catalog.entity.create', 'use', 'allow'],
      ]);

      // Should sync new role metadata and policies
      expect(storage.syncDefaultRoleMetadata).toHaveBeenCalledWith(
        'role:default/new-role',
      );
    });

    it('should not clean up when role name is unchanged', async () => {
      const storage = createRoleMetadataStorageMock();
      storage.getDefaultRole = jest.fn().mockResolvedValue({
        roleEntityRef: 'role:default/same-role',
        source: 'configuration',
        isDefault: true,
      });
      const enforcer = createEnforcerMock();
      enforcer.getFilteredPolicy = jest.fn().mockResolvedValue([]);

      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/same-role',
                basicPermissions: [
                  { permission: 'catalog-entity', action: 'read' },
                ],
              },
            },
          },
        },
      });

      const reader = new DefaultPermissionsReader(config);
      const syncher = new DefaultPermissionsSyncher(
        storage as any,
        enforcer as any,
        reader,
      );

      await syncher.sync();

      // Should NOT call removePolicies for cleanup since role name hasn't changed
      expect(enforcer.removePolicies).not.toHaveBeenCalled();
    });

    it('should handle cleanup when old role has no permissions', async () => {
      const storage = createRoleMetadataStorageMock();
      storage.getDefaultRole = jest.fn().mockResolvedValue({
        roleEntityRef: 'role:default/old-role',
        source: 'configuration',
        isDefault: true,
      });

      const enforcer = createEnforcerMock();
      enforcer.getFilteredPolicy = jest.fn().mockResolvedValue([]);

      const config = mockServices.rootConfig({
        data: {
          permission: {
            rbac: {
              defaultPermissions: {
                defaultRole: 'role:default/new-role',
                basicPermissions: [
                  { permission: 'catalog-entity', action: 'read' },
                ],
              },
            },
          },
        },
      });

      const reader = new DefaultPermissionsReader(config);
      const syncher = new DefaultPermissionsSyncher(
        storage as any,
        enforcer as any,
        reader,
      );

      await syncher.sync();

      expect(enforcer.getFilteredPolicy).toHaveBeenCalledWith(
        0,
        'role:default/old-role',
      );
      expect(enforcer.removePolicies).not.toHaveBeenCalled();
    });
  });
});

describe('buildDefaultRoleMetadata', () => {
  it('returns RoleMetadataDao with all required fields', () => {
    const roleRef = 'role:default/catalog-reader';
    const meta = buildDefaultRoleMetadata(roleRef);

    expect(meta.roleEntityRef).toBe(roleRef);
    expect(meta.author).toBe('application configuration');
    expect(meta.source).toBe('configuration');
    expect(meta.isDefault).toBe(true);
    expect(meta.description).toBe(
      'Role with default permissions for all users and groups.',
    );
    expect(meta.modifiedBy).toBe('application configuration');
    expect(meta.lastModified).toBeDefined();
    expect(meta.createdAt).toBeDefined();
    expect(typeof meta.lastModified).toBe('string');
    expect(typeof meta.createdAt).toBe('string');
  });
});
