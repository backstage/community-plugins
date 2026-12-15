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
  createRouteRef,
  createSubRouteRef,
} from '@backstage/frontend-plugin-api';

/**
 * RBAC root route, `/rbac` by default.
 * @public
 */
export const rootRouteRef = createRouteRef();

export const roleRouteRef = createSubRouteRef({
  parent: rootRouteRef,
  // Use /roles prefix because its part of the roles SubPage
  path: '/roles/:roleKind/:roleNamespace/:roleName',
});

export const createRoleRouteRef = createSubRouteRef({
  parent: rootRouteRef,
  // Use /roles prefix because its part of the roles SubPage
  path: '/roles/new',
});

export const editRoleRouteRef = createSubRouteRef({
  parent: rootRouteRef,
  // Use /roles prefix because its part of the roles SubPage
  path: '/roles/:roleKind/:roleNamespace/:roleName/edit',
});
