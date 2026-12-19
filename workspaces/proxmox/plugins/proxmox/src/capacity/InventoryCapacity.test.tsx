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
import { ProxmoxCapacity } from '@backstage-community/plugin-proxmox-common';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { inventory } from '../__fixtures__/inventory';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { InventoryPage } from '../inventory/InventoryPage';
import { formatRatio, freeToAssign } from './InventoryCapacity';

const GIB = 1024 ** 3;
const DAY = 24 * 60 * 60;
const NOW = Date.parse('2026-12-19T10:00:00Z') / 1000;
const HOMELAB = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
};

const capacity: ProxmoxCapacity = {
  generatedAt: '2026-12-19T10:00:00.000Z',
  warnings: [
    'The usage history of 1 storage could not be read; it has no forecast.',
  ],
  instances: [
    {
      ...HOMELAB,
      nodeCount: 2,
      cpus: 24,
      cpu: 0.33,
      memory: { used: 48 * GIB, total: 96 * GIB },
      guests: 5,
      runningGuests: 4,
      assignedCpus: 14,
      assignedMemory: 96 * GIB,
      configuredCpus: 16,
      configuredMemory: 104 * GIB,
    },
    // A single node: its row says it all.
    {
      connectionTitle: 'Office',
      instance: 'office.example.com:8006',
      nodeCount: 1,
      guests: 1,
      runningGuests: 1,
      assignedCpus: 1,
      assignedMemory: GIB,
      configuredCpus: 1,
      configuredMemory: GIB,
    },
  ],
  nodes: [
    {
      ...HOMELAB,
      node: 'pve1',
      status: 'online',
      cpus: 8,
      cpu: 0.5,
      memory: { used: 40 * GIB, total: 64 * GIB },
      guests: 4,
      runningGuests: 3,
      assignedCpus: 12,
      assignedMemory: 48 * GIB,
      configuredCpus: 14,
      configuredMemory: 56 * GIB,
    },
    {
      ...HOMELAB,
      node: 'pve2',
      status: 'online',
      cpus: 16,
      cpu: 0.25,
      memory: { used: 8 * GIB, total: 32 * GIB },
      guests: 1,
      runningGuests: 1,
      assignedCpus: 2,
      assignedMemory: 48 * GIB,
      configuredCpus: 2,
      configuredMemory: 48 * GIB,
    },
  ],
  storages: [
    {
      ...HOMELAB,
      storage: 'nfs',
      nodes: ['pve1', 'pve2'],
      shared: true,
      type: 'nfs',
      usage: { used: 50 * GIB, total: 100 * GIB },
      growthPerDay: 0,
    },
    {
      ...HOMELAB,
      storage: 'archive',
      nodes: ['pve2'],
      shared: false,
      type: 'dir',
      usage: { used: 50 * GIB, total: 100 * GIB },
      growthPerDay: GIB / 8,
      fullAt: NOW + 400 * DAY,
    },
    {
      ...HOMELAB,
      storage: 'local',
      nodes: ['pve1'],
      shared: false,
      type: 'dir',
      usage: { used: 88 * GIB, total: 100 * GIB },
      growthPerDay: GIB,
      fullAt: NOW + 12 * DAY,
    },
    {
      ...HOMELAB,
      storage: 'fresh',
      nodes: ['pve1'],
      shared: false,
      usage: { used: 10 * GIB, total: 100 * GIB },
    },
  ],
};

const api = {
  getInventory: jest.fn(),
  getReport: jest.fn(),
  getCapacity: jest.fn(),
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

const group = (name: string) => screen.findByRole('group', { name });

beforeEach(() => {
  jest.resetAllMocks();
  api.getInventory.mockResolvedValue(inventory);
  api.getCapacity.mockResolvedValue(capacity);
});

describe('the Capacity tab of the Proxmox page', () => {
  it('is a tab with a path of its own, and reads the capacity only when it is opened', async () => {
    await renderPage('/proxmox/guests');

    const tab = await screen.findByRole('tab', { name: 'Capacity' });
    expect(api.getCapacity).not.toHaveBeenCalled();
    await userEvent.click(tab);

    expect(await group('Nodes')).toBeInTheDocument();
    expect(screen.getByLabelText('path')).toHaveTextContent(
      '/proxmox/capacity',
    );
    expect(screen.getByRole('tab', { name: 'Capacity' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(api.getCapacity).toHaveBeenCalledTimes(1);
  });

  it('shows what is promised on each node and instance, and the storages by when they are full', async () => {
    await renderPage('/proxmox/capacity');

    const nodes = await group('Nodes');
    const pve1 = within(nodes).getByRole('row', { name: /pve1/ });
    expect(within(pve1).getByRole('link', { name: /pve1/ })).toHaveAttribute(
      'href',
      '/proxmox/instances/pve.example.com%3A8006/nodes/pve1',
    );
    expect(pve1).toHaveTextContent('3 running');
    expect(pve1).toHaveTextContent('of 4');
    expect(pve1).toHaveTextContent('1.5 : 1');
    expect(pve1).toHaveTextContent('12 of 8 CPUs');
    // 14 CPUs and 56 GiB when the stopped guest is started as well.
    expect(pve1).toHaveTextContent('1.8 : 1 CPU');
    expect(pve1).toHaveTextContent('87.5 % memory');
    expect(pve1).toHaveTextContent('75 %');
    expect(pve1).toHaveTextContent('48 GiB of 64 GiB');
    expect(pve1).toHaveTextContent('16 GiB');
    expect(pve1).toHaveTextContent('50 % CPU');
    expect(pve1).not.toHaveTextContent('overcommitted');
    // More memory promised than there is: nothing is free to assign.
    const pve2 = within(nodes).getByRole('row', { name: /pve2/ });
    expect(pve2).toHaveTextContent('150 %, overcommitted');
    expect(pve2).toHaveTextContent('0 B');

    // Only an instance with several nodes has sums worth a row.
    const instances = await group('Instances');
    const homelab = within(instances).getByRole('row', { name: /Homelab/ });
    expect(homelab).toHaveTextContent('2 nodes');
    expect(homelab).toHaveTextContent('0.6 : 1');
    expect(homelab).toHaveTextContent('100 %');
    expect(within(instances).queryByRole('row', { name: /Office/ })).toBeNull();

    // Soonest first; what does not fill up comes last.
    const storages = await group('Storages');
    const rows = within(storages).getAllByRole('row').slice(1);
    expect(
      rows.map(row => within(row).getByRole('rowheader').textContent),
    ).toEqual([
      expect.stringMatching(/^local/),
      expect.stringMatching(/^archive/),
      expect.stringMatching(/^(nfs|fresh)/),
      expect.stringMatching(/^(nfs|fresh)/),
    ]);
    expect(rows[0]).toHaveTextContent('88 %');
    expect(rows[0]).toHaveTextContent('+1 GiB');
    expect(rows[0]).toHaveTextContent('in 12 days, soon');
    expect(rows[1]).toHaveTextContent('+128 MiB');
    expect(rows[1]).toHaveTextContent('in 400 days');
    expect(rows[1]).not.toHaveTextContent('soon');
    const nfs = within(storages).getByRole('row', { name: /nfs/ });
    expect(nfs).toHaveTextContent('nfs, shared');
    expect(nfs).toHaveTextContent('not growing');
    expect(
      within(storages).getByRole('row', { name: /fresh/ }),
    ).toHaveTextContent('too little recorded');

    expect(screen.getByText(/^As of /)).toBeInTheDocument();
    expect(screen.getByText('Not everything could be read')).toBeVisible();
    expect(
      screen.getByText(/The usage history of 1 storage could not be read/),
    ).toBeInTheDocument();
  });

  it('reads again on request, keeps the figures when that fails, and says when it is not allowed', async () => {
    api.getCapacity.mockResolvedValueOnce({
      ...capacity,
      instances: [],
      warnings: [],
      limited: true,
    });
    const { unmount } = await renderPage('/proxmox/capacity');

    expect(
      await screen.findByText(
        /^As of .* Your permissions cover a part of the Proxmox inventory; only that part is listed\.$/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Instances' })).toBeNull();
    expect(screen.queryByText('Not everything could be read')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Read again' }));
    expect(await group('Instances')).toBeInTheDocument();

    api.getCapacity.mockRejectedValueOnce(new Error('proxmox is down'));
    await userEvent.click(screen.getByRole('button', { name: 'Read again' }));
    expect(
      await screen.findByText('The Proxmox capacity could not be read again'),
    ).toBeInTheDocument();
    expect(screen.getByText(/proxmox is down/)).toBeInTheDocument();
    expect(await group('Nodes')).toBeInTheDocument();
    unmount();

    api.getCapacity.mockRejectedValueOnce(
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
    await renderPage('/proxmox/capacity');
    expect(
      (await screen.findAllByText(/not allowed to view the Proxmox inventory/))
        .length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('formats a ratio and what is free to assign', () => {
    expect(formatRatio(12, 8)).toBe('1.5 : 1');
    expect(formatRatio(4, 16)).toBe('0.3 : 1');
    expect(formatRatio(4, undefined)).toBe('—');
    const figures = { ...capacity.nodes[0] };
    expect(freeToAssign(figures)).toBe(16 * GIB);
    expect(freeToAssign({ ...figures, assignedMemory: 80 * GIB })).toBe(0);
    expect(freeToAssign({ ...figures, memory: undefined })).toBeUndefined();
  });
});
