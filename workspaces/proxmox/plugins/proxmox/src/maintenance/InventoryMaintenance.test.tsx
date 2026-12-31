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
import { ProxmoxMaintenance } from '@backstage-community/plugin-proxmox-common';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { inventory } from '../__fixtures__/inventory';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { InventoryPage } from '../inventory/InventoryPage';
import { describeState } from './InventoryMaintenance';

const HOMELAB = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
};

const maintenance: ProxmoxMaintenance = {
  generatedAt: '2026-12-19T10:00:00.000Z',
  warnings: [
    'The status of the node pve4 on "Homelab" could not be read: timed out',
  ],
  nodes: [
    {
      ...HOMELAB,
      node: 'pve1',
      status: 'online',
      version: '8.4.5',
      uptime: 3600,
      runningKernel: '6.8.12-10-pve',
      pendingUpdates: 0,
      guests: 2,
      runningGuests: 1,
    },
    {
      ...HOMELAB,
      node: 'pve2',
      status: 'online',
      version: '8.4.1',
      uptime: 40 * 24 * 3600,
      runningKernel: '6.8.12-4-pve',
      newerKernel: '6.8.12-10-pve',
      pendingUpdates: 12,
      guests: 4,
      runningGuests: 3,
    },
    {
      ...HOMELAB,
      node: 'pve3',
      status: 'online',
      version: '8.4.5',
      runningKernel: '6.8.12-10-pve',
      pendingUpdates: 1,
      guests: 0,
      runningGuests: 0,
    },
    {
      ...HOMELAB,
      node: 'pve4',
      status: 'offline',
      guests: 1,
      runningGuests: 0,
    },
  ],
};

const api = {
  getInventory: jest.fn(),
  getReport: jest.fn(),
  getCapacity: jest.fn(),
  getMaintenance: jest.fn(),
};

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

const table = () => screen.findByRole('grid');

beforeEach(() => {
  jest.resetAllMocks();
  api.getInventory.mockResolvedValue(inventory);
  api.getMaintenance.mockResolvedValue(maintenance);
});

describe('the Maintenance tab of the Proxmox page', () => {
  it('is a tab with a path of its own, and reads only when it is opened', async () => {
    await renderPage('/proxmox/guests');

    const tab = await screen.findByRole('tab', { name: 'Maintenance' });
    expect(api.getMaintenance).not.toHaveBeenCalled();
    await userEvent.click(tab);

    expect(await table()).toBeInTheDocument();
    expect(screen.getByLabelText('path')).toHaveTextContent(
      '/proxmox/maintenance',
    );
    expect(screen.getByRole('tab', { name: 'Maintenance' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(api.getMaintenance).toHaveBeenCalledTimes(1);
  });

  it('lists the nodes with what is pending, those that wait for a reboot first', async () => {
    await renderPage('/proxmox/maintenance');

    const rows = within(await table())
      .getAllByRole('row')
      .slice(1);
    expect(
      rows.map(row => within(row).getByRole('rowheader').textContent),
    ).toEqual([
      expect.stringMatching(/^pve2/),
      expect.stringMatching(/^pve3/),
      expect.stringMatching(/^pve4/),
      expect.stringMatching(/^pve1/),
    ]);
    const [reboot, updates, offline, done] = rows;
    expect(within(reboot).getByRole('link', { name: /pve2/ })).toHaveAttribute(
      'href',
      '/proxmox/instances/pve.example.com%3A8006/nodes/pve2',
    );
    expect(reboot).toHaveTextContent('reboot pending');
    expect(reboot).toHaveTextContent('into kernel 6.8.12-10-pve');
    expect(reboot).toHaveTextContent('12 packages');
    expect(reboot).toHaveTextContent('8.4.1');
    expect(reboot).toHaveTextContent('kernel 6.8.12-4-pve');
    expect(reboot).toHaveTextContent('40d 0h 0m');
    expect(reboot).toHaveTextContent('3 running');
    expect(reboot).toHaveTextContent('of 4');
    expect(updates).toHaveTextContent('updates pending');
    expect(updates).toHaveTextContent('1 package');
    expect(updates).not.toHaveTextContent('1 packages');
    expect(done).toHaveTextContent('up to date');
    expect(done).toHaveTextContent('0 packages');
    // Nothing is known about a node that is down, and nothing is claimed.
    expect(offline).toHaveTextContent('offline');
    expect(offline).not.toHaveTextContent('up to date');

    expect(
      screen.getByText(/^Waiting for a reboot: 1 of 4 nodes, as of /),
    ).toBeInTheDocument();
    expect(screen.getByText(/proxmox:drain-node/)).toBeInTheDocument();
    expect(screen.getByText('Not everything could be read')).toBeVisible();
    expect(screen.getByText(/The status of the node pve4/)).toBeInTheDocument();
  });

  it('reads again on request, keeps the figures when that fails, and says when it is not allowed', async () => {
    api.getMaintenance.mockResolvedValueOnce({
      ...maintenance,
      nodes: maintenance.nodes.slice(0, 1),
      warnings: [],
      limited: true,
    });
    const { unmount } = await renderPage('/proxmox/maintenance');

    expect(
      await screen.findByText(
        /^Waiting for a reboot: 0 of 1 node, as of .* Your permissions cover a part of the Proxmox inventory; only that part is listed\.$/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Not everything could be read')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Read again' }));
    expect(
      await screen.findByText(/^Waiting for a reboot: 1 of 4 nodes/),
    ).toBeInTheDocument();

    api.getMaintenance.mockRejectedValueOnce(new Error('proxmox is down'));
    await userEvent.click(screen.getByRole('button', { name: 'Read again' }));
    expect(
      await screen.findByText(
        'The Proxmox maintenance view could not be read again',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/proxmox is down/)).toBeInTheDocument();
    expect(
      screen.getByText(/^Waiting for a reboot: 1 of 4 nodes/),
    ).toBeInTheDocument();
    unmount();

    api.getMaintenance.mockRejectedValueOnce(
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
    await renderPage('/proxmox/maintenance');
    expect(
      (await screen.findAllByText(/not allowed to view the Proxmox inventory/))
        .length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('grid')).toBeNull();
  });

  it('names the most pressing thing to do on a node', () => {
    const [done, reboot, updates, offline] = maintenance.nodes;
    expect(describeState(reboot)).toBe('reboot pending');
    expect(describeState(updates)).toBe('updates pending');
    expect(describeState(done)).toBe('up to date');
    expect(describeState(offline)).toBe('—');
    // The updates could not be read: not known to be up to date.
    expect(describeState({ ...done, pendingUpdates: undefined })).toBe('—');
  });
});
