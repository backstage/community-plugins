/*
 * Copyright 2025 The Backstage Authors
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

import { usePermission } from '@backstage/plugin-permission-react';
import { useTranslation } from './useTranslation';

const ALLOWED_TOOLTIP_KEYS = {
  edit: 'common.editRole',
  delete: 'common.deleteRole',
} as const;

const UNAUTHORIZED_TOOLTIP_KEYS = {
  edit: 'common.unauthorizedToEdit',
  delete: 'common.unauthorizedToDelete',
} as const;

export function useActionPermissionTooltip({
  permission,
  resourceRef,
  canAct,
  action,
  dataTestId,
  fallbackTooltip,
}: {
  permission: any;
  resourceRef: string;
  canAct: boolean;
  action: 'edit' | 'delete';
  dataTestId?: string;
  fallbackTooltip?: string;
}) {
  const { t } = useTranslation();
  const result = usePermission({ permission, resourceRef });

  const isLoading = result.loading;
  const isAllowed = result.allowed;
  const disable = !(isAllowed && canAct);

  let tooltipText: string;

  if (isLoading) {
    tooltipText = t('common.checkingPermissions');
  } else if (disable) {
    tooltipText = fallbackTooltip ?? t(UNAUTHORIZED_TOOLTIP_KEYS[action]);
  } else {
    tooltipText = fallbackTooltip ?? t(ALLOWED_TOOLTIP_KEYS[action]);
  }
  const testIdText = disable
    ? `disable-${action}-role-${resourceRef}`
    : `${action}-role-${resourceRef}`;

  return {
    isLoading,
    isAllowed,
    disable,
    tooltipText,
    testIdText: dataTestId ?? testIdText,
  };
}
