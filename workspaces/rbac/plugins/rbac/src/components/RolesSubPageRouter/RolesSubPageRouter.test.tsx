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
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { render, screen } from '@testing-library/react';

import { useIsPermissionEnabled } from '../../hooks/useIsPermissionEnabled';
import { useIsUserAuthorized } from '../../hooks/useIsUserAuthorized';
import { RolesSubPageRouter } from './RolesSubPageRouter';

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

jest.mock('@backstage/core-components', () => ({
  ErrorPage: jest.fn().mockImplementation(() => <div>Mocked ErrorPage</div>),
  Progress: jest.fn().mockImplementation(() => <div>Mocked Progress</div>),
}));

jest.mock('../RolesList/RolesList', () => ({
  RolesList: () => <div>RolesList</div>,
}));

jest.mock('../RoleOverview/RoleOverviewPage', () => ({
  RoleOverviewPage: () => <div>RoleOverview</div>,
}));

jest.mock('../CreateRole/CreateRolePage', () => ({
  CreateRolePage: () => <div>CreateRole</div>,
}));

jest.mock('../CreateRole/EditRolePage', () => ({
  EditRolePage: () => <div>EditRole</div>,
}));

const mockUseIsPermissionEnabled =
  useIsPermissionEnabled as jest.MockedFunction<typeof useIsPermissionEnabled>;
const mockUseIsUserAuthorized = useIsUserAuthorized as jest.MockedFunction<
  typeof useIsUserAuthorized
>;

// The router is mounted as the "roles" sub page, so mount it the same way here.
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/roles/*" element={<RolesSubPageRouter />} />
      </Routes>
    </MemoryRouter>,
  );

const routes = [
  { path: '/roles', page: 'RolesList' },
  { path: '/roles/new', page: 'CreateRole' },
  { path: '/roles/user/testns/testname', page: 'RoleOverview' },
  { path: '/roles/user/testns/testname/edit', page: 'EditRole' },
];

describe('RolesSubPageRouter', () => {
  beforeEach(() => {
    mockUseIsPermissionEnabled.mockReturnValue(true);
    mockUseIsUserAuthorized.mockReturnValue({
      loading: false,
      authorized: true,
      error: undefined,
    });
  });

  it.each(routes)('renders $page when path is $path', ({ path, page }) => {
    renderAt(path);

    expect(screen.getByText(page)).toBeInTheDocument();
    for (const other of routes.filter(r => r.page !== page)) {
      expect(screen.queryByText(other.page)).not.toBeInTheDocument();
    }
    expect(screen.queryByText('Mocked ErrorPage')).not.toBeInTheDocument();
  });

  it.each(routes)(
    'renders ErrorPage instead of $page when permission framework is disabled',
    ({ path, page }) => {
      mockUseIsPermissionEnabled.mockReturnValue(false);
      renderAt(path);

      expect(screen.getByText('Mocked ErrorPage')).toBeInTheDocument();
      expect(screen.queryByText(page)).not.toBeInTheDocument();
    },
  );
});
