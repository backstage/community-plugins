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

import { ResponseError } from '@backstage/errors';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { ProxmoxReport } from '@backstage-community/plugin-proxmox-common';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { inventory } from '../__fixtures__/inventory';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { InventoryPage } from '../inventory/InventoryPage';

const GIB = 1024 ** 3;
const HOMELAB = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
};
const guest = (vmid: number, name: string, more?: object) => ({
  type: 'vm' as const,
  vmid,
  name,
  node: 'pve1',
  status: 'running',
  tags: [],
  ...more,
});

const report: ProxmoxReport = {
  generatedAt: '2026-12-19T10:00:00.000Z',
  warnings: [
    'The usage history of 1 guest could not be read; it was not checked for size.',
  ],
  findings: [
    {
      kind: 'no-entity',
      message: 'No catalog entity refers to this virtual machine.',
      ...HOMELAB,
      guest: guest(102, 'db-01', { pool: 'team-b', tags: ['db', 'prod'] }),
    },
    {
      kind: 'no-entity',
      message: 'No catalog entity refers to this container.',
      ...HOMELAB,
      guest: guest(201, 'cache-01', { type: 'container', status: 'stopped' }),
    },
    {
      kind: 'missing-target',
      message:
        'The entity names the guest 150, which does not exist on "Homelab".',
      ...HOMELAB,
      entityRef: 'component:default/gone',
    },
    {
      kind: 'oversized',
      message:
        'This virtual machine used on average 3 % of its 8 CPUs and 20 % of its 16 GiB of memory over the last week.',
      ...HOMELAB,
      guest: guest(101, 'web-01'),
      oversized: ['cpu'],
      cpus: 8,
      cpu: 0.03,
      memory: { used: 8 * GIB, total: 16 * GIB },
    },
    {
      kind: 'stopped-with-disk',
      message:
        'This virtual machine is stopped and has 32 GiB of disk space allocated.',
      ...HOMELAB,
      guest: guest(103, 'old', { status: 'stopped' }),
      diskSize: 32 * GIB,
    },
    {
      kind: 'stale-backup',
      message: 'The last backup of this virtual machine is 12 days old.',
      ...HOMELAB,
      guest: guest(101, 'web-01'),
      lastBackup: Date.parse('2026-12-07T10:00:00Z') / 1000,
    },
    {
      kind: 'stale-backup',
      message: 'This virtual machine has no backup.',
      ...HOMELAB,
      guest: guest(103, 'old', { status: 'stopped' }),
    },
  ],
};

const api = { getInventory: jest.fn(), getReport: jest.fn() };

function Location() {
  return <output aria-label="path">{useLocation().pathname}</output>;
}

function renderPage(path: string) {
  return renderInTestApp(
    <>
      <Location />
      <Routes>
        <Route path="/proxmox/*" element={<InventoryPage />} />
      </Routes>
    </>,
    {
      initialRouteEntries: [path],
      apis: [[proxmoxApiRef, api]],
      mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
    },
  );
}

const group = (name: RegExp) => screen.findByRole('group', { name });

beforeEach(() => {
  jest.resetAllMocks();
  api.getInventory.mockResolvedValue(inventory);
  api.getReport.mockResolvedValue(report);
});

describe('the Reports tab of the Proxmox page', () => {
  it('is a tab with a path of its own, and reads the report only when it is opened', async () => {
    await renderPage('/proxmox/guests');

    const tab = await screen.findByRole('tab', { name: 'Reports' });
    expect(api.getReport).not.toHaveBeenCalled();
    await userEvent.click(tab);

    expect(await group(/^Not in the catalog/)).toBeInTheDocument();
    expect(screen.getByLabelText('path')).toHaveTextContent('/proxmox/reports');
    expect(screen.getByRole('tab', { name: 'Reports' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(api.getReport).toHaveBeenCalledTimes(1);
  });

  it('shows the findings by kind, with links to the guests and entities', async () => {
    await renderPage('/proxmox/reports');

    const noEntity = await group(/^Not in the catalog/);
    expect(
      within(noEntity).getByRole('heading', { name: 'Not in the catalog (2)' }),
    ).toBeInTheDocument();
    expect(
      within(noEntity).getByText(/no catalog entity refers to/),
    ).toBeInTheDocument();
    const db = within(noEntity).getByRole('row', { name: /db-01/ });
    expect(within(db).getByRole('link', { name: /db-01/ })).toHaveAttribute(
      'href',
      '/proxmox/instances/pve.example.com%3A8006/guests/102',
    );
    expect(db).toHaveTextContent('Virtual machine 102');
    expect(db).toHaveTextContent('Homelab');
    expect(db).toHaveTextContent('node pve1');
    expect(db).toHaveTextContent('team-b');
    expect(db).toHaveTextContent('db, prod');
    expect(
      within(noEntity).getByRole('row', { name: /cache-01/ }),
    ).toHaveTextContent('Container 201');

    const missing = await group(/^Missing in Proxmox/);
    expect(
      within(missing).getByRole('heading', { name: 'Missing in Proxmox (1)' }),
    ).toBeInTheDocument();
    expect(within(missing).getByRole('link', { name: /gone/ })).toHaveAttribute(
      'href',
      '/catalog/default/component/gone',
    );
    expect(
      within(missing).getByText(
        'The entity names the guest 150, which does not exist on "Homelab".',
      ),
    ).toBeInTheDocument();

    const stopped = await group(/^Stopped, with disk/);
    expect(within(stopped).getByRole('row', { name: /old/ })).toHaveTextContent(
      '32 GiB',
    );

    const oversized = await group(/^Oversized/);
    const web = within(oversized).getByRole('row', { name: /web-01/ });
    expect(web).toHaveTextContent('3 % of 8 CPUs');
    expect(web).toHaveTextContent('50 % of 16 GiB');
    // Only the CPUs are marked; the memory is in use.
    expect(within(web).getAllByText('oversized')).toHaveLength(1);

    // A kind without findings says so instead of showing an empty table.
    const noBackup = await group(/^No backup job/);
    expect(
      within(noBackup).getByRole('heading', { name: 'No backup job (0)' }),
    ).toBeInTheDocument();
    expect(
      within(noBackup).getByText('Every guest is covered by a backup job.'),
    ).toBeInTheDocument();
    expect(within(noBackup).queryByRole('grid')).not.toBeInTheDocument();

    // When the last good backup was made, and "never" without one.
    const stale = await group(/^No recent backup/);
    expect(
      within(stale).getByRole('heading', { name: 'No recent backup (2)' }),
    ).toBeInTheDocument();
    expect(within(stale).getByText(/more than eight days old/)).toBeVisible();
    const staleWeb = within(stale).getByRole('row', { name: /web-01/ });
    expect(staleWeb).toHaveTextContent('12 days ago');
    expect(staleWeb).toHaveTextContent('2026');
    expect(within(stale).getByRole('row', { name: /old/ })).toHaveTextContent(
      'never',
    );

    expect(screen.getByText(/^7 findings, as of /)).toBeInTheDocument();
    expect(
      screen.getByText('Not everything could be checked'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/The usage history of 1 guest could not be read/),
    ).toBeInTheDocument();
    // The lists of the inventory are not shown here.
    expect(screen.queryByText('Catalog entities are not shown')).toBeNull();
  });

  it('makes the report again on request, keeps the last one when that fails, and says when it is partial', async () => {
    api.getReport.mockResolvedValueOnce({
      ...report,
      findings: report.findings.slice(0, 1),
      warnings: [],
      limited: true,
    });
    await renderPage('/proxmox/reports');

    expect(
      await screen.findByText(
        /^1 finding, as of .* Your permissions cover a part of the Proxmox inventory; the report is about that part\.$/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Not everything could be checked')).toBeNull();

    await userEvent.click(
      screen.getByRole('button', { name: 'Make the report again' }),
    );
    expect(await screen.findByText(/^7 findings/)).toBeInTheDocument();
    expect(api.getReport).toHaveBeenCalledTimes(2);

    api.getReport.mockRejectedValueOnce(new Error('proxmox is down'));
    await userEvent.click(
      screen.getByRole('button', { name: 'Make the report again' }),
    );
    expect(
      await screen.findByText('The Proxmox report could not be made again'),
    ).toBeInTheDocument();
    expect(screen.getByText(/proxmox is down/)).toBeInTheDocument();
    expect(screen.getByText(/^7 findings/)).toBeInTheDocument();
  });

  it('says when the report is not allowed or cannot be made, and offers a retry', async () => {
    api.getReport.mockRejectedValueOnce(
      await ResponseError.fromResponse(
        new Response(
          JSON.stringify({
            error: {
              name: 'NotAllowedError',
              message: 'You are not allowed to view the Proxmox inventory',
            },
          }),
          { status: 403, headers: { 'content-type': 'application/json' } },
        ) as any,
      ),
    );
    const { unmount } = await renderPage('/proxmox/reports');
    expect(
      (await screen.findAllByText(/not allowed to view the Proxmox inventory/))
        .length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('group')).toBeNull();
    unmount();

    api.getReport.mockRejectedValueOnce(new Error('backend is down'));
    await renderPage('/proxmox/reports');
    expect(
      await screen.findByText('The Proxmox report could not be made'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /again|retry/i }));
    expect(await group(/^Oversized/)).toBeInTheDocument();
  });
});
