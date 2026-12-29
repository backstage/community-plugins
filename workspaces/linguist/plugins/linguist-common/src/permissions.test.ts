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
  linguistAdminReadPermission,
  linguistEntityRefreshPermission,
  linguistPermissions,
} from './permissions';

describe('linguist permissions', () => {
  it('defines the admin permissions and lists them', () => {
    expect(linguistAdminReadPermission).toMatchObject({
      type: 'basic',
      name: 'linguist.admin.read',
      attributes: { action: 'read' },
    });
    expect(linguistEntityRefreshPermission).toMatchObject({
      type: 'resource',
      name: 'linguist.entity.refresh',
      resourceType: 'catalog-entity',
      attributes: { action: 'update' },
    });
    expect(linguistPermissions).toEqual(
      expect.arrayContaining([
        linguistAdminReadPermission,
        linguistEntityRefreshPermission,
      ]),
    );
    expect(linguistPermissions).toHaveLength(4);
  });
});
