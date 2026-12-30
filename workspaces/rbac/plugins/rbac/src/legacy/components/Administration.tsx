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
import { SidebarItem } from '@backstage/core-components';

import { default as RbacIcon } from '@mui/icons-material/VpnKeyOutlined';

import { useIsPermissionEnabled } from '../../hooks/useIsPermissionEnabled';
import { useIsUserAuthorized } from '../../hooks/useIsUserAuthorized';

export const Administration = () => {
  const isPermissionEnabled = useIsPermissionEnabled();
  const { loading: isUserLoading, authorized: isUserAuthorized } =
    useIsUserAuthorized();

  if (!isUserLoading && isPermissionEnabled) {
    return isUserAuthorized ? (
      <SidebarItem text="RBAC" to="rbac" icon={RbacIcon} />
    ) : null;
  }
  return null;
};
