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

import { screen, fireEvent, waitFor, within } from '@testing-library/react';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import { coreApis } from '@backstage/frontend-plugin-api';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { SWRConfig } from 'swr';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { linguistApiRef } from '../../api';
import { LinguistAdminPage } from './LinguistAdminPage';

const status = {
  config: {
    schedule: {
      frequency: { minutes: 5 },
      timeout: { minutes: 2 },
      initialDelay: null,
      scope: null,
    },
    batchSize: 50,
    useSourceLocation: false,
    age: { days: 30 },
    kind: ['Component', 'API'],
    linguistJsOptions: { ignoredLanguages: ['Markdown'] },
  },
  task: {
    id: 'linguist_process_entities',
    scheduled: true,
    status: 'idle' as const,
    lastRunStartedAt: null,
    lastRunEndedAt: '2026-12-24T09:55:00.000Z',
    lastRunError: 'Last run failed, see backend logs',
    nextRunAt: '2026-12-24T10:00:00.000Z',
  },
  counts: { total: 30, processed: 20, pending: 6, stale: 4 },
};

const makeItems = (offset: number, n: number) =>
  Array.from({ length: n }, (_, i) => ({
    entityRef: `component:default/svc-${String(offset + i).padStart(2, '0')}`,
    state: 'processed' as const,
    processedDate: '2026-12-01T00:00:00.000Z',
    languages: [{ name: 'TypeScript', percentage: 90 }],
  }));

function setup(opts: { read?: boolean; refresh?: boolean } = {}) {
  const linguistApi = {
    getLanguages: jest.fn(),
    getAdminStatus: jest.fn().mockResolvedValue(status),
    listAdminEntities: jest.fn(async ({ offset, limit }) => ({
      items: makeItems(offset, Math.min(limit, 30 - offset)),
      totalCount: 30,
    })),
    refreshEntity: jest.fn().mockResolvedValue(undefined),
  };
  const toastApi = { post: jest.fn(() => ({ close: jest.fn() })) };
  const permissionApi = mockApis.permission({
    authorize: req => {
      const allowed =
        req.permission.name === 'linguist.admin.read'
          ? opts.read !== false
          : opts.refresh !== false;
      return allowed ? AuthorizeResult.ALLOW : AuthorizeResult.DENY;
    },
  });
  return {
    linguistApi,
    toastApi,
    render: () =>
      renderInTestApp(
        <TestApiProvider
          apis={[
            [linguistApiRef, linguistApi],
            [coreApis.toast, toastApi],
            [permissionApiRef, permissionApi],
          ]}
        >
          {/* usePermission caches results globally; isolate each render */}
          <SWRConfig value={{ provider: () => new Map() }}>
            <LinguistAdminPage />
          </SWRConfig>
        </TestApiProvider>,
        {
          mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
        },
      ),
  };
}

describe('LinguistAdminPage', () => {
  it('shows a permission message and loads nothing when admin read is denied', async () => {
    const { linguistApi, render } = setup({ read: false });
    await render();
    expect(
      await screen.findByText(/don't have permission to view/i),
    ).toBeInTheDocument();
    expect(linguistApi.getAdminStatus).not.toHaveBeenCalled();
    expect(linguistApi.listAdminEntities).not.toHaveBeenCalled();
  });

  it('renders config, schedule, counts and a paged table, and refreshes an entity', async () => {
    const { linguistApi, toastApi, render } = setup();
    await render();

    // config is shown as readable text, never JSON
    expect(await screen.findByText('Component, API')).toBeInTheDocument();
    expect(screen.getByText('Ignored languages')).toBeInTheDocument();
    expect(screen.getByText('Markdown')).toBeInTheDocument();
    expect(screen.getByText('50 entities per run')).toBeInTheDocument();
    expect(screen.getByText('30 days')).toBeInTheDocument();
    expect(screen.queryByText(/[{}]/)).not.toBeInTheDocument();
    // schedule
    expect(screen.getByText('Every 5 minutes')).toBeInTheDocument();
    expect(screen.getByText('Last run failed')).toBeInTheDocument();
    expect(
      screen.getByText('Last run failed, see backend logs'),
    ).toBeInTheDocument();
    // counts, with what they mean
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(
      screen.getByText('67% of entities have language data'),
    ).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(
      screen.getByText('13% of entities are older than 30 days'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: '20 processed, 6 pending and 4 stale of 30 entities',
      }),
    ).toBeInTheDocument();
    // table page 1
    expect(
      await screen.findByRole('link', { name: 'component:default/svc-00' }),
    ).toHaveAttribute('href', '/catalog/default/component/svc-00');
    expect(
      await screen.findByText('component:default/svc-00'),
    ).toBeInTheDocument();
    expect(linguistApi.listAdminEntities).toHaveBeenCalledWith(
      expect.objectContaining({ offset: 0, limit: 25 }),
    );

    // next page
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(
      await screen.findByText('component:default/svc-25'),
    ).toBeInTheDocument();
    expect(linguistApi.listAdminEntities).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: 25, limit: 25 }),
    );

    // refresh success
    const [refresh] = await screen.findAllByRole('button', {
      name: /refresh component:default\/svc-25/i,
    });
    fireEvent.click(refresh);
    // waitFor is used only for mock-call assertions; DOM queries use findBy*.
    await waitFor(() =>
      expect(toastApi.post).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'success' }),
      ),
    );
    expect(linguistApi.refreshEntity).toHaveBeenCalledWith(
      'component:default/svc-25',
    );

    // refresh failure
    linguistApi.refreshEntity.mockRejectedValueOnce(new Error('boom'));
    // the page stays put, the row shows pending and status is refetched
    expect(linguistApi.listAdminEntities).toHaveBeenCalledTimes(2); // pages 1 and 2 only
    const row = await screen.findByRole('row', {
      name: /component:default\/svc-25/,
    });
    expect(await within(row).findByText('Pending')).toBeInTheDocument();
    expect(linguistApi.getAdminStatus).toHaveBeenCalledTimes(2);
    const [retry] = await screen.findAllByRole('button', {
      name: /refresh component:default\/svc-25/i,
    });
    fireEvent.click(retry);
    await waitFor(() =>
      expect(toastApi.post).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'danger' }),
      ),
    );
  });

  it('disables refresh when the refresh permission is denied', async () => {
    const { render } = setup({ refresh: false });
    await render();
    const [refresh] = await screen.findAllByRole('button', {
      name: /refresh component:default\/svc-00/i,
    });
    expect(refresh).toBeDisabled();
  });
});
