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
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';

import { screen } from '@testing-library/react';

import { useCheckIfLicensePluginEnabled } from '../../hooks/useCheckIfLicensePluginEnabled';
import { useIsPermissionEnabled } from '../../hooks/useIsPermissionEnabled';
import { useIsUserAuthorized } from '../../hooks/useIsUserAuthorized';
import { useRoles } from '../../hooks/useRoles';
import { RbacPage } from './RbacPage';

jest.mock('@backstage/plugin-permission-react', () => ({
  usePermission: jest.fn(),
  RequirePermission: jest.fn(),
}));

jest.mock('../../hooks/useCheckIfLicensePluginEnabled', () => ({
  useCheckIfLicensePluginEnabled: jest.fn(),
}));

jest.mock('../../hooks/useRoles', () => ({
  useRoles: jest.fn(),
}));

jest.mock('../../hooks/useIsPermissionEnabled', () => ({
  useIsPermissionEnabled: jest.fn(() => true),
}));

jest.mock('../../hooks/useIsUserAuthorized', () => ({
  useIsUserAuthorized: jest.fn(() => ({
    loading: false,
    authorized: true,
    error: undefined,
  })),
}));

const mockUseRoles = useRoles as jest.MockedFunction<typeof useRoles>;

const mockUseCheckIfLicensePluginEnabled =
  useCheckIfLicensePluginEnabled as jest.MockedFunction<
    typeof useCheckIfLicensePluginEnabled
  >;

const mockUseIsPermissionEnabled =
  useIsPermissionEnabled as jest.MockedFunction<typeof useIsPermissionEnabled>;
const mockUseIsUserAuthorized = useIsUserAuthorized as jest.MockedFunction<
  typeof useIsUserAuthorized
>;

describe('RbacPage', () => {
  beforeEach(() => {
    mockUseIsPermissionEnabled.mockReturnValue(true);
    mockUseIsUserAuthorized.mockReturnValue({
      loading: false,
      authorized: true,
      error: undefined,
    });
    mockUseRoles.mockReturnValue({
      loading: true,
      data: [],
      error: {
        rolesError: '',
        policiesError: '',
        roleConditionError: '',
      },
      retry: { roleRetry: jest.fn(), policiesRetry: jest.fn() },
      createRoleAllowed: false,
      createRoleLoading: false,
    });
    mockUseCheckIfLicensePluginEnabled.mockReturnValue({
      loading: false,
      isEnabled: false,
      licenseCheckError: {
        message: '',
        name: '',
      },
    });
  });

  it('should render if authorized', async () => {
    await renderInTestApp(
      <TestApiProvider apis={[]}>
        <RbacPage />
      </TestApiProvider>,
    );

    // PluginHeader
    // Breadcrump
    expect(screen.getByRole('link', { name: 'RBAC' })).toBeInTheDocument();

    // Both views are offered; switching and the URL behavior are covered by
    // RbacPageContent.test.tsx.
    expect(screen.getByRole('tab', { name: 'Roles' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      screen.getByRole('tab', { name: 'Permissions by plugin' }),
    ).toHaveAttribute('aria-selected', 'false');
  });

  it('should not render if not authorized', async () => {
    mockUseIsUserAuthorized.mockReturnValue({
      loading: false,
      authorized: false,
      error: undefined,
    });

    await renderInTestApp(
      <TestApiProvider apis={[]}>
        <RbacPage />
      </TestApiProvider>,
    );
    expect(
      screen.getByText(
        'ERROR 403: Insufficient permissions to access this page',
      ),
    ).toBeInTheDocument();
  });

  it('should not render if loading', async () => {
    mockUseIsUserAuthorized.mockReturnValue({
      loading: true,
      authorized: false,
      error: undefined,
    });

    const { queryByText } = await renderInTestApp(
      <TestApiProvider apis={[]}>
        <RbacPage />
      </TestApiProvider>,
    );
    // The PluginHeader is always shown
    expect(queryByText('RBAC')).toBeInTheDocument();
    // But the tabs are not
    expect(queryByText('Roles')).not.toBeInTheDocument();
    expect(queryByText('Not Found')).not.toBeInTheDocument();
  });
});
