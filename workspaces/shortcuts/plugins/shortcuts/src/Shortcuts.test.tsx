/*
 * Copyright 2021 The Backstage Authors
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
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen, waitFor } from '@testing-library/react';
import { Shortcuts } from './Shortcuts';
import { DefaultShortcutsApi, shortcutsApiRef } from './api';

import { SidebarOpenStateProvider } from '@backstage/core-components';
import { coreApis } from '@backstage/frontend-plugin-api';

describe('Shortcuts', () => {
  it('displays an add button', async () => {
    await renderInTestApp(
      <SidebarOpenStateProvider value={{ isOpen: true, setOpen: _open => {} }}>
        <TestApiProvider
          apis={[
            [coreApis.toast, { post: jest.fn() }],
            [shortcutsApiRef, new DefaultShortcutsApi(mockApis.storage())],
          ]}
        >
          <Shortcuts />
        </TestApiProvider>
      </SidebarOpenStateProvider>,
    );
    await waitFor(() => !screen.queryByTestId('progress'));
    expect(screen.getByText('Add Shortcuts')).toBeInTheDocument();
  });

  it('renders saved shortcuts directly in the sidebar, without their own scroll container', async () => {
    const storage = mockApis.storage();
    await storage.set('items', [
      { id: 'one', url: '/one', title: 'First shortcut' },
      { id: 'two', url: '/two', title: 'Second shortcut' },
    ]);
    await renderInTestApp(
      <SidebarOpenStateProvider value={{ isOpen: true, setOpen: _open => {} }}>
        <TestApiProvider
          apis={[
            [coreApis.toast, { post: jest.fn() }],
            [shortcutsApiRef, new DefaultShortcutsApi(storage)],
          ]}
        >
          <nav aria-label="sidebar">
            <Shortcuts />
          </nav>
        </TestApiProvider>
      </SidebarOpenStateProvider>,
    );

    const sidebar = screen.getByRole('navigation', { name: 'sidebar' });
    const itemRoot = (element: HTMLElement) => {
      let node = element;
      while (node.parentElement !== sidebar) {
        node = node.parentElement!;
      }
      return node;
    };

    const roots = [
      itemRoot(screen.getByText('Add Shortcuts')),
      itemRoot(await screen.findByText('First shortcut')),
      itemRoot(screen.getByText('Second shortcut')),
    ];
    // Each item is its own child of the sidebar. A scroll wrapper around the
    // items would make them share one root and scroll on their own.
    expect(new Set(roots).size).toBe(3);
  });
});
