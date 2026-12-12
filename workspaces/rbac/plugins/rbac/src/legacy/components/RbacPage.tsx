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
import { useEffect, useMemo } from 'react';
import { useAsync } from 'react-use';

import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';

import { ErrorPage, Progress } from '@backstage/core-components';
import {
  BreadcrumbEntry,
  coreApis,
  useApi,
} from '@backstage/frontend-plugin-api';
import {
  Container,
  HeaderTab,
  PluginHeader,
  PluginHeaderBreadcrumbEntry,
} from '@backstage/ui';

import { default as RbacIcon } from '@mui/icons-material/VpnKeyOutlined';

import { rbacApiRef } from '../../api/RBACBackendClient';
import { DeleteDialogContextProvider } from '../../components/DeleteDialogContext';

import { PermissionsMatrix } from '../../components/PermissionsMatrix/PermissionsMatrix';
import { AccessCheck } from '../../components/AccessCheck/AccessCheck';

import { useTranslation } from '../../hooks/useTranslation';

// unbounded routes from legacy just to get their path property
import {
  createRoleRouteRef,
  editRoleRouteRef,
  roleListRouteRef,
  roleRouteRef,
} from '../routes';

import { RolesList } from '../../components/RolesList/RolesList';
import { CreateRolePage } from '../../components/CreateRole/CreateRolePage';
import { EditRolePage } from '../../components/CreateRole/EditRolePage';
import { RoleOverviewPage } from '../../components/RoleOverview/RoleOverviewPage';

export const RbacPage = () => {
  const { t } = useTranslation();

  const config = useApi(coreApis.config);
  const isPermissionsEnabled = config.getOptionalBoolean('permission.enabled');

  const rbacApi = useApi(rbacApiRef);
  const { loading: isUserLoading, value: result } = useAsync(
    async () => await rbacApi.getUserAuthorization(),
    [],
  );
  const hasAccess = result?.status === 'Authorized';

  const tabs = useMemo<HeaderTab[]>(() => {
    if (isUserLoading || !hasAccess) {
      return [];
    }
    return [
      {
        id: 'roles',
        label: t('permissionsMatrix.tabs.roles'),
        href: 'roles',
        matchStrategy: 'prefix',
      },
      {
        id: 'permissions',
        label: t('permissionsMatrix.tabs.permissionsByPlugin'),
        href: 'permissions',
        matchStrategy: 'prefix',
      },
      {
        id: 'access-check',
        label: t('accessCheck.tab'),
        href: 'access-check',
        matchStrategy: 'prefix',
      },
    ];
  }, [isUserLoading, hasAccess, t]);

  const currentPath = useLocation().pathname;
  const nav = useNavigate();
  useEffect(() => {
    // Route is a root route like `/rbac`
    if (currentPath.indexOf('/', 1) === -1 && tabs.length > 0) {
      nav(tabs[0].href);
    }
  }, [currentPath, nav, tabs]);

  // For the legacy system we hard coded here some breadcrumbs.
  const breadcrumbs = useMemo<PluginHeaderBreadcrumbEntry[]>(() => {
    const entries: PluginHeaderBreadcrumbEntry[] = [];
    const pathParts = currentPath.replace(/^\//, '').split('/');

    // RBAC root route
    if (pathParts[0]) {
      entries.push({
        href: `/${pathParts[0]}`,
        label: t('page.title'),
      });
    }

    const currentTab = tabs.find(tab => tab.href === pathParts[1]);
    if (currentTab) {
      entries.push({
        href: `/${pathParts.slice(0, 2).join('/')}`,
        label: currentTab.label,
      });

      if (currentTab?.id === 'roles') {
        if (pathParts[2] === 'new') {
          entries.push({
            href: `/${pathParts.slice(0, 3).join('/')}`,
            label: t('page.createRole'),
          });
        }

        if (pathParts[2] === 'role' && pathParts.length >= 5) {
          entries.push({
            href: `/${pathParts.slice(0, 5).join('/')}`,
            label: `${pathParts[2]}:${pathParts[3]}/${pathParts[4]}`,
          });
        }

        if (
          pathParts[2] === 'role' &&
          pathParts.length >= 6 &&
          pathParts[5] === 'edit'
        ) {
          entries.push({
            href: `/${pathParts.slice(0, 5).join('/')}`,
            label: t('page.editRole'),
          });
        }
      }
    }

    return entries;
  }, [currentPath, tabs, t]);

  return (
    <>
      <PluginHeader
        title={t('page.title')}
        icon={<RbacIcon />}
        breadcrumbs={breadcrumbs}
        tabs={tabs}
      />

      {!isPermissionsEnabled ? (
        <ErrorPage
          status="404"
          statusMessage={t('errors.rbacDisabled')}
          additionalInfo={t('errors.rbacDisabledInfo')}
        />
      ) : null}

      {isPermissionsEnabled && isUserLoading ? (
        <Container>
          <Progress />
        </Container>
      ) : null}

      {isPermissionsEnabled && !isUserLoading && !hasAccess ? (
        <Container>
          <ErrorPage status="403" statusMessage={t('errors.notAllowed')} />
        </Container>
      ) : null}

      {isPermissionsEnabled && !isUserLoading && hasAccess ? (
        <DeleteDialogContextProvider>
          <Routes>
            {/* <Route index Component={RolesTabRouter} /> */}
            <Route
              path={roleListRouteRef.path}
              element={
                <div>
                  <BreadcrumbEntry entry={{ href: 'asd', label: 'asd' }}>
                    <RolesList />
                  </BreadcrumbEntry>
                </div>
              }
            />
            <Route path={roleRouteRef.path} Component={RoleOverviewPage} />
            <Route path={createRoleRouteRef.path} Component={CreateRolePage} />
            <Route path={editRoleRouteRef.path} Component={EditRolePage} />
            <Route path="permissions" Component={PermissionsMatrix} />
            <Route path="access-check" Component={AccessCheck} />
          </Routes>
        </DeleteDialogContextProvider>
      ) : null}
    </>
  );
};
// TODO ToastContextProvider
