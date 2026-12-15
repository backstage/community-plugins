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

import { render, screen } from '@testing-library/react';

import { useIsPermissionEnabled } from '../../hooks/useIsPermissionEnabled';
import { useIsUserAuthorized } from '../../hooks/useIsUserAuthorized';
import { Administration } from './Administration';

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
  SidebarItem: jest
    .fn()
    .mockImplementation(() => <div data-testid="mockSidebarItem">RBAC</div>),
}));

const mockedSidebarItem = SidebarItem as jest.MockedFunction<
  typeof SidebarItem
>;

const mockUseIsPermissionEnabled =
  useIsPermissionEnabled as jest.MockedFunction<typeof useIsPermissionEnabled>;
const mockUseIsUserAuthorized = useIsUserAuthorized as jest.MockedFunction<
  typeof useIsUserAuthorized
>;

describe('RBAC component', () => {
  beforeEach(() => {
    mockedSidebarItem.mockClear();
    mockUseIsPermissionEnabled.mockReturnValue(true);
    mockUseIsUserAuthorized.mockReturnValue({
      loading: false,
      authorized: true,
      error: undefined,
    });
  });

  it('renders Administration sidebar item if user is authorized', async () => {
    render(<Administration />);
    expect(mockedSidebarItem).toHaveBeenCalled();
    expect(screen.queryByText('RBAC')).toBeInTheDocument();
  });

  it('does not render Administration sidebar item if user is not authorized', async () => {
    mockUseIsUserAuthorized.mockReturnValue({
      loading: false,
      authorized: false,
      error: undefined,
    });

    render(<Administration />);
    expect(mockedSidebarItem).not.toHaveBeenCalled();
    expect(screen.queryByText('RBAC')).toBeNull();
  });

  it('does not render Administration sidebar item if user loading state is true', async () => {
    mockUseIsUserAuthorized.mockReturnValue({
      loading: true,
      authorized: false,
      error: undefined,
    });

    render(<Administration />);
    expect(mockedSidebarItem).not.toHaveBeenCalled();
    expect(screen.queryByText('RBAC')).toBeNull();
  });

  it('does not render Administration sidebar item if plugin is disabled in the configuration', async () => {
    mockUseIsPermissionEnabled.mockReturnValue(false);

    render(<Administration />);
    expect(mockedSidebarItem).not.toHaveBeenCalled();
    expect(screen.queryByText('RBAC')).toBeNull();
  });
});
