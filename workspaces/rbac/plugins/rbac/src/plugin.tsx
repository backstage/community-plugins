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
  createFrontendPlugin,
  PageBlueprint,
  SubPageBlueprint,
} from '@backstage/frontend-plugin-api';

import { default as RbacIcon } from '@mui/icons-material/VpnKeyOutlined';

import { rbacApi, licensedUsersApi } from './apis';
import { rootRouteRef } from './routes';
import { rbacTranslationRef } from './alpha';

/**
 * RBAC page
 * @public
 */
export const rbacPage = PageBlueprint.make({
  params: {
    path: '/rbac',
    title: rbacTranslationRef('page.title'),
    icon: <RbacIcon />,
    routeRef: rootRouteRef,
  },
});

export const rolesSubPage = SubPageBlueprint.make({
  name: 'roles',
  params: {
    path: 'roles',
    title: rbacTranslationRef('permissionsMatrix.tabs.roles'),
    loader: async () =>
      import('./components/RolesSubPageRouter/RolesSubPageRouter').then(m => (
        <m.RolesSubPageRouter />
      )),
  },
});

export const permissionsSubPage = SubPageBlueprint.make({
  name: 'permissions',
  params: {
    path: 'permissions',
    title: rbacTranslationRef('permissionsMatrix.tabs.permissionsByPlugin'),
    loader: async () =>
      import('./components/PermissionsMatrix/PermissionsMatrix').then(m => (
        <m.PermissionsMatrix />
      )),
  },
});

export const accessCheckSubPage = SubPageBlueprint.make({
  name: 'accessCheck',
  params: {
    path: 'access-check',
    title: rbacTranslationRef('accessCheck.tab'),
    loader: async () =>
      import('./components/AccessCheck/AccessCheck').then(m => (
        <m.AccessCheck />
      )),
  },
});

/**
 * RBAC plugin
 * @public
 */
export const rbacPlugin = createFrontendPlugin({
  pluginId: 'rbac',
  icon: <RbacIcon />,
  info: { packageJson: () => import('../package.json') },
  extensions: [
    rbacApi,
    rbacPage,
    rolesSubPage,
    permissionsSubPage,
    accessCheckSubPage,
    licensedUsersApi,
  ],
  routes: {
    root: rootRouteRef,
  },
});
