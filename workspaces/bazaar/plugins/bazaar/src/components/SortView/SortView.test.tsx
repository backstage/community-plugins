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

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import {
  catalogApiRef,
  entityPresentationApiRef,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { coreApis } from '@backstage/frontend-plugin-api';
import { bazaarApiRef } from '../../api';
import { SortView } from './SortView';

const project = (id: number, title: string, overrides = {}) => ({
  id,
  title,
  entity_ref: null,
  description: `About ${title}`,
  status: 'proposed',
  size: 'small',
  community: '',
  docs: '',
  responsible: 'Some Team',
  start_date: '2026-03-10T12:41:41.941Z',
  end_date: null,
  updated_at: `2026-01-${String(id).padStart(2, '0')}T00:00:00.000Z`,
  members_count: id,
  ...overrides,
});

const user = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'User',
  metadata: { name: 'jane', namespace: 'default' },
};

const component = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'my-service', namespace: 'default' },
};

const setup = async (projects = [project(1, 'Alpha'), project(2, 'Beta')]) => {
  let members: { user_id: string; join_date: string }[] = [];
  const bazaarApi = {
    getProjects: jest.fn().mockResolvedValue({ data: projects }),
    getProjectById: jest.fn(async (id: number) => ({
      json: async () => ({ data: projects.filter(p => p.id === id) }),
    })),
    getMembers: jest.fn(async () => ({ data: members })),
    addMember: jest.fn(async (_id: number, userId: string) => {
      members = [{ user_id: userId, join_date: '2026-01-01T00:00:00.000Z' }];
    }),
    deleteMember: jest.fn(async () => {
      members = [];
    }),
    addProject: jest.fn().mockResolvedValue({ status: 'ok' }),
    updateProject: jest.fn().mockResolvedValue({ status: 'ok' }),
    deleteProject: jest.fn().mockResolvedValue(undefined),
  };
  const catalogApi = {
    getEntities: jest.fn(async ({ filter }) => ({
      items: filter.kind.includes('User') ? [user] : [component],
    })),
  };
  const identityApi = {
    getProfileInfo: async () => ({ displayName: 'Jane Doe' }),
  };
  const toastApi = { post: jest.fn() };
  const presentation = {
    entityRef: 'user:default/jane',
    primaryTitle: 'Jane Doe',
  };
  const entityPresentationApi = {
    forEntity: () => ({
      snapshot: presentation,
      promise: Promise.resolve(presentation),
    }),
  };

  await renderInTestApp(
    <TestApiProvider
      apis={[
        [bazaarApiRef, bazaarApi as any],
        [catalogApiRef, catalogApi as any],
        [entityPresentationApiRef, entityPresentationApi as any],
        [coreApis.toast, toastApi as any],
        [coreApis.identity, identityApi as any],
      ]}
    >
      <SortView />
    </TestApiProvider>,
    { mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef } },
  );
  await screen.findByRole('heading', { name: projects.at(-1)!.title });

  return { bazaarApi };
};

const cardTitles = () =>
  screen.getAllByRole('heading', { level: 3 }).map(h => h.textContent);

describe('SortView', () => {
  it('sorts and searches projects', async () => {
    await setup();
    expect(cardTitles()).toEqual(['Beta', 'Alpha']);

    await userEvent.click(
      screen.getByRole('button', { name: /Sort projects/ }),
    );
    await userEvent.click(await screen.findByRole('option', { name: 'A-Z' }));
    expect(cardTitles()).toEqual(['Alpha', 'Beta']);

    await userEvent.type(screen.getByRole('searchbox'), 'bet');
    expect(cardTitles()).toEqual(['Beta']);

    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'missing');
    expect(
      screen.getByText('Please add projects to the Bazaar.'),
    ).toBeInTheDocument();
  });

  it('validates the form and adds a project with a catalog user', async () => {
    const { bazaarApi } = await setup();

    await userEvent.click(screen.getByRole('button', { name: 'Add project' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add project' });
    const form = within(dialog);

    await userEvent.click(form.getByRole('button', { name: 'Submit' }));
    expect(
      await form.findByText('Please enter a title for your project'),
    ).toBeInTheDocument();
    expect(form.getByText('Please enter a description')).toBeInTheDocument();
    expect(
      form.getByText('Please select or enter a responsible user'),
    ).toBeInTheDocument();
    expect(bazaarApi.addProject).not.toHaveBeenCalled();

    await userEvent.type(form.getByRole('textbox', { name: /Title/ }), 'New');
    await userEvent.type(
      form.getByRole('textbox', { name: /Description/ }),
      'Text',
    );
    const responsible = form.getByRole('combobox', { name: /responsible/ });
    await userEvent.type(responsible, 'jan');
    await userEvent.click(
      await screen.findByRole('option', { name: 'Jane Doe' }),
    );
    expect(responsible).toHaveValue('Jane Doe');

    await userEvent.click(form.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(bazaarApi.addProject).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'New',
          description: 'Text',
          status: 'proposed',
          size: 'medium',
          responsible: 'user:default/jane',
          entityRef: null,
          startDate: null,
          endDate: null,
        }),
      ),
    );
  });

  it('edits a project with a free text responsible and clears a date', async () => {
    const { bazaarApi } = await setup();

    await userEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    const info = within(await screen.findByRole('dialog', { name: 'Alpha' }));
    expect(info.getByText('2026-03-10')).toBeInTheDocument();

    await userEvent.click(info.getByRole('button', { name: 'Edit project' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Edit project' }),
    );
    const responsible = form.getByRole('combobox', { name: /responsible/ });
    expect(responsible).toHaveValue('Some Team');

    await userEvent.click(
      form.getByRole('button', { name: 'Clear start date' }),
    );
    await userEvent.clear(responsible);
    await userEvent.type(responsible, 'Other Team');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(await form.findByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(bazaarApi.updateProject).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 1,
          responsible: 'Other Team',
          startDate: null,
        }),
      ),
    );
  });

  it('links a project to an entity and deletes a project', async () => {
    const { bazaarApi } = await setup();

    await userEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    const info = within(await screen.findByRole('dialog', { name: 'Alpha' }));

    await userEvent.click(info.getByRole('button', { name: 'Link project' }));
    const link = within(
      await screen.findByRole('dialog', { name: 'Select entity' }),
    );
    expect(link.getByRole('combobox')).toHaveValue('my-service');
    await userEvent.click(link.getByRole('button', { name: 'OK' }));
    expect(bazaarApi.updateProject).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 1,
        entityRef: 'component:default/my-service',
      }),
    );

    await userEvent.click(
      await info.findByRole('button', { name: 'Edit project' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Delete project' }),
    );
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Delete project' }),
    );
    await userEvent.click(confirm.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(bazaarApi.deleteProject).toHaveBeenCalledWith(1),
    );
  });

  it('unlinks a project from its entity', async () => {
    const { bazaarApi } = await setup([
      project(1, 'Alpha', { entity_ref: 'component:default/my-service' }),
    ]);

    await userEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    const info = within(await screen.findByRole('dialog', { name: 'Alpha' }));

    await userEvent.click(
      await info.findByRole('button', { name: 'Unlink project' }),
    );
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Unlink project' }),
    );
    expect(confirm.getByText('my-service')).toBeInTheDocument();
    expect(bazaarApi.updateProject).not.toHaveBeenCalled();

    await userEvent.click(confirm.getByRole('button', { name: 'Unlink' }));
    await waitFor(() =>
      expect(bazaarApi.updateProject).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, entityRef: null }),
      ),
    );
  });

  it('joins and leaves a project', async () => {
    const { bazaarApi } = await setup([
      project(1, 'Alpha', { community: 'https://example.com/chat' }),
    ]);

    await userEvent.click(screen.getByRole('button', { name: 'Alpha' }));
    const info = within(await screen.findByRole('dialog', { name: 'Alpha' }));
    expect(info.queryByText('Jane Doe')).not.toBeInTheDocument();
    // The community link is only available to members
    expect(info.getByRole('link', { name: 'Community' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await userEvent.click(info.getByRole('button', { name: 'Join' }));
    expect(
      await info.findByRole('button', { name: 'Leave' }),
    ).toBeInTheDocument();
    expect(await info.findByText('Jane Doe')).toBeInTheDocument();
    expect(info.getByRole('link', { name: 'Community' })).toHaveAttribute(
      'href',
      'https://example.com/chat',
    );
    expect(bazaarApi.addMember).toHaveBeenCalledWith(1, 'Jane Doe');

    await userEvent.click(info.getByRole('button', { name: 'Leave' }));
    expect(
      await info.findByRole('button', { name: 'Join' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(info.queryByText('Jane Doe')).not.toBeInTheDocument(),
    );
    expect(bazaarApi.deleteMember).toHaveBeenCalledWith(1, 'Jane Doe');
  });

  it('pages through projects', async () => {
    await setup(
      Array.from({ length: 14 }, (_, i) => project(i + 1, `Project ${i + 1}`)),
    );
    expect(cardTitles()).toHaveLength(12);
    expect(cardTitles()[0]).toBe('Project 14');
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(cardTitles()).toEqual(['Project 2', 'Project 1']);
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(cardTitles()).toHaveLength(12);
  });
});
