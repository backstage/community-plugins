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
import { useAsync } from 'react-use';

import { ErrorPage, Progress } from '@backstage/core-components';
import { BreadcrumbEntry, useApi } from '@backstage/frontend-plugin-api';
import { Container } from '@backstage/ui';
import { RequirePermission } from '@backstage/plugin-permission-react';

import { policyEntityCreatePermission } from '@backstage-community/plugin-rbac-common';

import { rbacApiRef } from '../../api/RBACBackendClient';
import { MemberEntity } from '../../types';
import { RoleForm } from './RoleForm';
import { RoleFormValues } from './types';
import { useTranslation } from '../../hooks/useTranslation';

export const CreateRolePageContent = () => {
  const rbacApi = useApi(rbacApiRef);
  const { t } = useTranslation();
  const {
    loading: membersLoading,
    value: members,
    error: membersError,
  } = useAsync(async () => {
    return await rbacApi.getMembers(1, 1);
  });

  const canReadUsersAndGroups =
    !membersLoading &&
    !membersError &&
    Array.isArray(members) &&
    members.length > 0;

  const initialValues: RoleFormValues = {
    name: '',
    namespace: 'default',
    kind: 'role',
    description: '',
    selectedMembers: [],
    selectedPlugins: [],
    permissionPoliciesRows: [],
  };

  if (membersLoading) {
    return <Progress />;
  }

  if (!canReadUsersAndGroups) {
    return <ErrorPage statusMessage={t('errors.unauthorized')} />;
  }

  return (
    <RoleForm
      initialValues={initialValues}
      titles={{
        formTitle: t('roleForm.titles.createRole'),
        nameAndDescriptionTitle: t('roleForm.titles.nameAndDescription'),
        usersAndGroupsTitle: t('roleForm.titles.usersAndGroups'),
        permissionPoliciesTitle: t('roleForm.titles.permissionPolicies'),
      }}
      membersData={{
        members: [] as MemberEntity[],
        loading: false,
        error: (membersError as unknown as Error) || {
          name: (members as unknown as Response)?.status,
          message: (members as unknown as Response)?.statusText,
        },
      }}
    />
  );
};

export const CreateRolePage = () => {
  const { t } = useTranslation();

  const title = t('page.createRole');

  return (
    <BreadcrumbEntry entry={{ href: 'new', label: title }}>
      {/* <Header title={title} /> */}
      <Container>
        <RequirePermission permission={policyEntityCreatePermission}>
          <CreateRolePageContent />
        </RequirePermission>
      </Container>
    </BreadcrumbEntry>
  );
};
