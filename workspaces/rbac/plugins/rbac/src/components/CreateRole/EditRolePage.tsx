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
import { useParams } from 'react-router-dom';

import {
  ErrorPage,
  Progress,
  useQueryParamState,
} from '@backstage/core-components';
import { BreadcrumbEntry } from '@backstage/frontend-plugin-api';
import { Container } from '@backstage/ui';

import { usePermissionPolicies } from '../../hooks/usePermissionPolicies';
import { useSelectedMembers } from '../../hooks/useSelectedMembers';
import { RoleForm } from './RoleForm';
import { RoleFormValues } from './types';
import { capitalizeFirstLetter } from '../../utils/string-utils';
import { useTranslation } from '../../hooks/useTranslation';

export const EditRolePageContent = () => {
  const { roleName, roleNamespace, roleKind } = useParams();
  const { t } = useTranslation();
  const [queryParamState] = useQueryParamState<number>('activeStep');
  const {
    selectedMembers,
    members,
    role,
    loading: loadingMembers,
    roleError,
    membersError,
    canReadUsersAndGroups,
  } = useSelectedMembers(
    roleName ? `${roleKind}:${roleNamespace}/${roleName}` : '',
  );

  const { data, loading: loadingPolicies } = usePermissionPolicies(
    `${roleKind}:${roleNamespace}/${roleName}`,
  );

  const initialValues: RoleFormValues = {
    name: roleName || '',
    namespace: roleNamespace || 'default',
    kind: roleKind || 'role',
    description: role?.metadata?.description ?? '',
    owner: role?.metadata?.owner ?? '',
    selectedMembers,
    selectedPlugins: data
      .map(pp => pp.plugin)
      .filter((p, i, ar) => ar.indexOf(p) === i)
      .map(sp => ({
        label: capitalizeFirstLetter(sp),
        value: sp,
      })),
    permissionPoliciesRows: data,
  };

  if (loadingMembers || loadingPolicies) {
    return <Progress />;
  }
  if (roleError.name) {
    return (
      <ErrorPage status={roleError.name} statusMessage={roleError.message} />
    );
  }
  if (role?.metadata?.isDefault) {
    return <ErrorPage statusMessage={t('errors.defaultRoleReadOnly')} />;
  }
  if (!canReadUsersAndGroups) {
    return <ErrorPage statusMessage={t('errors.unauthorized')} />;
  }

  return (
    <RoleForm
      initialValues={initialValues}
      titles={{
        formTitle: t('roleForm.titles.editRole'),
        nameAndDescriptionTitle: t('roleForm.titles.nameAndDescription'),
        usersAndGroupsTitle: t('roleForm.titles.usersAndGroups'),
        permissionPoliciesTitle: t('roleForm.titles.permissionPolicies'),
      }}
      roleName={roleName ? `${roleKind}:${roleNamespace}/${roleName}` : ''}
      step={Number(queryParamState)}
      membersData={{
        members,
        loading: loadingMembers,
        error: membersError,
      }}
      submitLabel={t('roleForm.steps.save')}
    />
  );
};

export const EditRolePage = () => {
  const { t } = useTranslation();
  const { roleName, roleNamespace, roleKind } = useParams();

  const overviewHref = `roles/${roleKind}/${roleNamespace}/${roleName}`;
  const overviewTitle = `${roleKind}:${roleNamespace}/${roleName}`;
  const editTitle = t('page.editRole');

  return (
    <BreadcrumbEntry entry={{ href: overviewHref, label: overviewTitle }}>
      <BreadcrumbEntry entry={{ href: 'edit', label: editTitle }}>
        {/* <Header title={editTitle} /> */}
        <Container>
          <EditRolePageContent />
        </Container>
      </BreadcrumbEntry>
    </BreadcrumbEntry>
  );
};
