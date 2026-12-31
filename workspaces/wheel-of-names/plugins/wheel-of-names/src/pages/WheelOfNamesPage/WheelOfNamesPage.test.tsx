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
import { Entity } from '@backstage/catalog-model';
import { configApiRef } from '@backstage/core-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WheelOfNamesPage } from './WheelOfNamesPage';

const user = (name: string, displayName: string): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'User',
  metadata: { name, uid: `user-${name}` },
  spec: { profile: { displayName } },
});

const engineering: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Group',
  metadata: { name: 'engineering', uid: 'group-engineering' },
  spec: { type: 'team', profile: { displayName: 'Engineering' } },
};

const jane = user('jane', 'Jane Doe');
const john = user('john', 'John Smith');

describe('WheelOfNamesPage', () => {
  beforeAll(() => {
    window.IntersectionObserver = jest.fn().mockImplementation(() => ({
      observe: jest.fn(),
      disconnect: jest.fn(),
    }));
    // jsdom has no canvas; the wheel skips drawing when there is no context
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  it('searches the catalog, adds users and group members, and removes them again', async () => {
    const catalogApi = {
      queryEntities: jest.fn().mockResolvedValue({
        items: [jane, engineering],
        totalItems: 2,
        pageInfo: {},
      }),
      getEntities: jest.fn().mockResolvedValue({ items: [john] }),
    };

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [configApiRef, mockApis.config()],
        ]}
      >
        <WheelOfNamesPage />
      </TestApiProvider>,
    );

    // No participants yet, so there is no wheel to spin
    expect(screen.queryByRole('button', { name: 'Spin!' })).toBeNull();

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search users and groups' }),
      'e',
    );

    expect(await screen.findByText('2 results')).toBeInTheDocument();
    expect(catalogApi.queryEntities).toHaveBeenCalledWith(
      expect.objectContaining({
        fullTextFilter: expect.objectContaining({ term: 'e' }),
      }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Add Jane Doe' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Add Engineering' }),
    );

    expect(catalogApi.getEntities).toHaveBeenCalledWith({
      filter: {
        kind: 'User',
        'relations.memberOf': ['group:default/engineering'],
      },
    });

    const selected = await screen.findByRole('list', {
      name: 'Selected participants',
    });
    expect(screen.getByText('Selected Participants (2)')).toBeInTheDocument();
    expect(within(selected).getByText('Jane Doe')).toBeInTheDocument();
    expect(within(selected).getByText('John Smith')).toBeInTheDocument();
    expect(
      within(selected).getByText('From group: engineering'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Spin!' })).toBeEnabled();

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove Jane Doe' }),
    );
    expect(screen.getByText('Selected Participants (1)')).toBeInTheDocument();
    expect(within(selected).queryByText('Jane Doe')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    expect(
      screen.queryByRole('list', { name: 'Selected participants' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Spin!' })).toBeNull();
  });

  it('tells the user when the search matches nothing', async () => {
    const catalogApi = {
      queryEntities: jest
        .fn()
        .mockResolvedValue({ items: [], totalItems: 0, pageInfo: {} }),
      getEntities: jest.fn(),
    };

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [configApiRef, mockApis.config()],
        ]}
      >
        <WheelOfNamesPage />
      </TestApiProvider>,
    );

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search users and groups' }),
      'nobody',
    );

    expect(
      await screen.findByText(
        'No users or groups found. Try a different search term.',
      ),
    ).toBeInTheDocument();
  });
});
