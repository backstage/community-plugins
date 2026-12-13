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
import { Route, Routes } from 'react-router-dom';

import { ErrorPage } from '@backstage/core-components';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';

import { useTranslation } from '../../hooks/useTranslation';
import {
  createRoleRouteRef,
  editRoleRouteRef,
  roleRouteRef,
} from '../../routes';

import { RolesList } from '../RolesList/RolesList';
import { CreateRolePage } from '../CreateRole/CreateRolePage';
import { EditRolePage } from '../CreateRole/EditRolePage';
import { RoleOverviewPage } from '../RoleOverview/RoleOverviewPage';
import { ToastContextProvider } from '../ToastContext';
import { DeleteDialogContextProvider } from '../DeleteDialogContext';

/**
 * @public
 */
export const RolesSubPageRouter = () => {
  const config = useApi(coreApis.config);
  const { t } = useTranslation();
  const isRBACPluginEnabled = config.getOptionalBoolean('permission.enabled');

  if (!isRBACPluginEnabled) {
    return (
      <ErrorPage
        status="404"
        statusMessage={t('errors.rbacDisabled')}
        additionalInfo={t('errors.rbacDisabledInfo')}
      />
    );
  }

  const createPath = createRoleRouteRef.path.replace('/roles', '');
  const editPath = editRoleRouteRef.path.replace('/roles', '');
  const viewPath = roleRouteRef.path.replace('/roles', '');

  return (
    <ToastContextProvider>
      <DeleteDialogContextProvider>
        <Routes>
          <Route index Component={RolesList} />
          <Route path={createPath} Component={CreateRolePage} />
          <Route path={editPath} Component={EditRolePage} />
          <Route path={viewPath} Component={RoleOverviewPage} />
        </Routes>
      </DeleteDialogContextProvider>
    </ToastContextProvider>
  );
};
