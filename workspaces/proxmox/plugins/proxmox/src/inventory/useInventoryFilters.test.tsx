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

import { act, renderHook } from '@testing-library/react';
import { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { useInventoryFilters } from './useInventoryFilters';

function render(initialEntry: string) {
  return renderHook(
    () => ({ ...useInventoryFilters(), location: useLocation() }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
      ),
    },
  );
}

describe('useInventoryFilters', () => {
  it('reads the filters from the URL', () => {
    const { result } = render(
      '/proxmox/guests?status=stopped&tag=prod&tag=web&instance=pve.example.com%3A8006&q=db&other=1',
    );

    expect(result.current.filters).toEqual({
      instance: ['pve.example.com:8006'],
      node: [],
      type: [],
      status: ['stopped'],
      tag: ['prod', 'web'],
      owner: [],
      q: 'db',
    });
    expect(result.current.search).toBe(
      '?status=stopped&tag=prod&tag=web&instance=pve.example.com%3A8006&q=db&other=1',
    );

    expect(render('/proxmox/guests').result.current).toMatchObject({
      filters: {
        instance: [],
        node: [],
        type: [],
        status: [],
        tag: [],
        owner: [],
        q: '',
      },
      search: '',
    });
  });

  it('writes changes to the URL and clears only its own parameters', () => {
    const { result } = render('/proxmox/guests?other=1');

    act(() => result.current.setFilter('status', ['stopped']));
    act(() => result.current.setFilter('tag', ['prod', 'web']));
    act(() => result.current.setFilter('q', 'db 1'));
    expect(result.current.location.pathname).toBe('/proxmox/guests');
    expect(result.current.location.search).toBe(
      '?other=1&status=stopped&tag=prod&tag=web&q=db+1',
    );
    expect(result.current.filters).toMatchObject({
      status: ['stopped'],
      tag: ['prod', 'web'],
      q: 'db 1',
    });

    // Replacing and emptying a filter.
    act(() => result.current.setFilter('tag', ['dev']));
    act(() => result.current.setFilter('q', ''));
    act(() => result.current.setFilter('status', []));
    expect(result.current.location.search).toBe('?other=1&tag=dev');

    act(() => result.current.setFilter('instance', ['a:8006']));
    act(() => result.current.clearFilters());
    expect(result.current.location.search).toBe('?other=1');
    expect(result.current.filters.tag).toEqual([]);
  });
});
