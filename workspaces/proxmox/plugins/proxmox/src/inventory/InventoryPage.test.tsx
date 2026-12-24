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
import { identityApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { cluster, onlineNode, runningVm } from '../__fixtures__/details';
import { protectedGuest } from '../__fixtures__/protection';
import { vmGuestInfo } from '../__fixtures__/guestInfo';
import {
  healthyCluster,
  standaloneHealth,
  troubledCluster,
} from '../__fixtures__/health';
import { guestTasks, nodeTasks } from '../__fixtures__/tasks';
import { inventory } from '../__fixtures__/inventory';
import {
  guestHistory,
  instanceHistory,
  nodeHistory,
} from '../__fixtures__/usage';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { InventoryPage } from './InventoryPage';
import { sortRows } from './InventoryTables';

// The header of the app renders the registered entries; here they are made
// visible as plain links.
jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  BreadcrumbEntry: (props: {
    entry?: { href: string; label: string };
    children: ReactNode;
  }) => (
    <>
      {props.entry && (
        <a rel="up" href={props.entry.href}>
          {props.entry.label}
        </a>
      )}
      {props.children}
    </>
  ),
}));

const HOMELAB = 'pve.example.com:8006';
const HOMELAB_PATH = `/proxmox/instances/${encodeURIComponent(HOMELAB)}`;

const api = {
  getInventory: jest.fn(),
  getInstanceDetails: jest.fn(),
  getNodeDetails: jest.fn(),
  getGuestDetails: jest.fn(),
  getInstanceUsageHistory: jest.fn(),
  getNodeUsageHistory: jest.fn(),
  getGuestUsageHistory: jest.fn(),
  setGuestPower: jest.fn(),
  getGuestInfo: jest.fn(),
  getGuestProtection: jest.fn(),
  getGuestTasks: jest.fn(),
  getInstanceHealth: jest.fn(),
  getNodeTasks: jest.fn(),
  getReport: jest.fn(),
  getMaintenance: jest.fn(),
  getCapacity: jest.fn(),
};

/** What the client throws when the backend answers with "not allowed". */
function notAllowed(message: string) {
  return ResponseError.fromResponse(
    new Response(
      JSON.stringify({
        error: { name: 'NotAllowedError', message },
        response: { statusCode: 403 },
      }),
      { status: 403, headers: { 'content-type': 'application/json' } },
    ) as any,
  );
}

/**
 * @param denied - the permissions the user does not have; the backend is
 * not asked what the user may do when left out
 */
function renderPage(path: string, denied?: string[]) {
  const getAccess = async () => ({
    permissions: Object.fromEntries(
      (denied ?? []).map(name => [name, 'denied' as const]),
    ),
  });
  return renderInTestApp(
    <Routes>
      <Route path="/proxmox/*" element={<InventoryPage />} />
    </Routes>,
    {
      initialRouteEntries: [path],
      apis: [
        [proxmoxApiRef, denied ? { ...api, getAccess } : api],
        [
          identityApiRef,
          {
            getBackstageIdentity: async () => ({
              type: 'user' as const,
              userEntityRef: 'user:default/jane',
              ownershipEntityRefs: [
                'user:default/jane',
                'group:default/team-a',
              ],
            }),
            getProfileInfo: async () => ({}),
            getCredentials: async () => ({}),
            signOut: async () => {},
          },
        ],
      ],
      mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
    },
  );
}

/** The header cells of the rows of the table that is shown, in order. */
async function rowNames(): Promise<string[]> {
  const table = await screen.findByRole('grid');
  return within(table)
    .getAllByRole('rowheader')
    .map(cell => cell.textContent ?? '');
}

beforeEach(() => {
  jest.resetAllMocks();
  api.getInventory.mockResolvedValue(inventory);
  api.getGuestUsageHistory.mockResolvedValue(guestHistory);
  api.getNodeUsageHistory.mockResolvedValue(nodeHistory);
  api.getInstanceUsageHistory.mockResolvedValue(instanceHistory);
  api.getGuestInfo.mockResolvedValue(vmGuestInfo);
  api.getGuestProtection.mockResolvedValue(protectedGuest);
  api.getGuestTasks.mockResolvedValue(guestTasks);
  api.getInstanceHealth.mockResolvedValue(healthyCluster);
  api.getNodeTasks.mockResolvedValue(nodeTasks);
  api.getReport.mockResolvedValue({
    generatedAt: '',
    findings: [],
    warnings: [],
  });
  api.getMaintenance.mockResolvedValue({
    generatedAt: '',
    nodes: [],
    warnings: [],
  });
  api.getCapacity.mockResolvedValue({
    generatedAt: '',
    instances: [],
    nodes: [],
    storages: [],
    warnings: [],
  });
});

describe('InventoryPage', () => {
  it('says so when the backend does not allow the inventory, or the resource of a page', async () => {
    const denied = await notAllowed(
      'You are not allowed to view the Proxmox inventory; it requires the "proxmox.inventory.read" permission',
    );
    api.getInventory.mockRejectedValue(denied);
    api.getGuestDetails.mockRejectedValue(denied);

    const lists = await renderPage('/proxmox');
    expect(
      await screen.findByText(
        'You are not allowed to view the Proxmox inventory',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /requires the "proxmox\.inventory\.read" permission\. Ask an administrator of this portal for access\./,
      ),
    ).toBeInTheDocument();
    // Neither lists nor an error with a retry, and no second attempt.
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(api.getInventory).toHaveBeenCalledTimes(1);
    lists.unmount();

    const page = await renderPage(`${HOMELAB_PATH}/guests/100`);
    expect(
      await screen.findByText(
        'You are not allowed to view this Proxmox virtual machine or container',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Status' })).toBeNull();
    // The cards of the guest are not there to ask for more.
    expect(api.getGuestTasks).not.toHaveBeenCalled();
    expect(api.getGuestProtection).not.toHaveBeenCalled();
    expect(api.getGuestDetails).toHaveBeenCalledTimes(1);
    page.unmount();

    // A permission for some resources: the lists show them, and the page of
    // a resource outside them says that it is not theirs to see.
    api.getInventory.mockResolvedValue({
      ...inventory,
      instances: [],
      nodes: [],
      storages: [],
      guests: inventory.guests.slice(0, 1),
      limited: true,
    });
    api.getNodeDetails.mockRejectedValue(
      await notAllowed(
        'You are not allowed to view this part of the Proxmox inventory; your "proxmox.inventory.read" permission does not cover it',
      ),
    );
    const limited = await renderPage('/proxmox/guests');
    expect(await rowNames()).toHaveLength(1);
    expect(
      screen.getByText(
        /Your permissions cover a part of the Proxmox inventory/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('No Proxmox instance is configured'),
    ).not.toBeInTheDocument();
    limited.unmount();
    await renderPage(`${HOMELAB_PATH}/nodes/pve1`);
    expect(
      await screen.findByText('You are not allowed to view this Proxmox node'),
    ).toBeInTheDocument();
    expect(screen.getByText(/does not cover it\. Ask an/)).toBeInTheDocument();
  });

  it('leaves out what the user may not read, without asking the backend for it', async () => {
    const overview = await renderPage('/proxmox/overview', [
      'proxmox.report.read',
      'proxmox.capacity.read',
      'proxmox.maintenance.read',
      'proxmox.health.read',
    ]);
    expect(
      await screen.findAllByText('You are not allowed to see its health.'),
    ).not.toHaveLength(0);
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual([
      'Overview',
      'Virtual machines and containers',
      'Nodes',
      'Storages',
      'Instances',
    ]);
    for (const title of [
      'Report findings',
      'Nodes to maintain',
      'Storages running full',
    ]) {
      expect(screen.queryByText(title)).not.toBeInTheDocument();
    }
    expect(api.getInventory).toHaveBeenCalledTimes(1);
    for (const read of [
      api.getReport,
      api.getCapacity,
      api.getMaintenance,
      api.getInstanceHealth,
    ]) {
      expect(read).not.toHaveBeenCalled();
    }
    overview.unmount();

    // A view that is opened by its address says why it shows nothing.
    const reports = await renderPage('/proxmox/reports', [
      'proxmox.report.read',
    ]);
    expect(
      await screen.findByText(
        'It requires the "proxmox.report.read" permission. Ask an administrator of this portal for access.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Reports' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Capacity' })).toBeInTheDocument();
    expect(api.getReport).not.toHaveBeenCalled();
    reports.unmount();

    // Without the inventory there is nothing to ask for at all.
    jest.clearAllMocks();
    const lists = await renderPage('/proxmox', ['proxmox.inventory.read']);
    expect(
      await screen.findByText(
        'You are not allowed to view the Proxmox inventory',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(api.getInventory).not.toHaveBeenCalled();
    lists.unmount();

    await renderPage(`${HOMELAB_PATH}/guests/100`, ['proxmox.inventory.read']);
    expect(
      await screen.findByText(
        'You are not allowed to view this Proxmox virtual machine or container',
      ),
    ).toBeInTheDocument();
    for (const read of [
      api.getGuestDetails,
      api.getGuestUsageHistory,
      api.getGuestInfo,
      api.getGuestProtection,
      api.getGuestTasks,
    ]) {
      expect(read).not.toHaveBeenCalled();
    }
  });

  it('opens on the overview: the inventory in figures, and a card per node', async () => {
    await renderPage('/proxmox');

    expect(
      await screen.findByRole('tab', { name: 'Overview', selected: true }),
    ).toBeInTheDocument();
    const card = (name: string) => within(screen.getByRole('group', { name }));
    expect(card('Nodes online').getByText('2 / 3')).toBeInTheDocument();
    expect(card('Nodes online').getByText('1 not online')).toBeInTheDocument();
    expect(
      card('Virtual machines running').getByText('1 / 2'),
    ).toBeInTheDocument();
    expect(card('Containers running').getByText('2 / 3')).toBeInTheDocument();
    expect(card('Instances reachable').getByText('2 / 2')).toBeInTheDocument();
    expect(
      card('CPU in use').getByRole('meter', { name: 'CPU' }),
    ).toHaveAttribute('aria-valuetext', '45 % of 20 CPUs');
    expect(
      card('Memory in use').getByRole('meter', { name: 'Memory' }),
    ).toHaveAttribute('aria-valuetext', '25 % - 18 GiB of 72 GiB');
    expect(
      card('Storage used').getByRole('meter', { name: 'Storage' }),
    ).toHaveAttribute('aria-valuetext', expect.stringMatching(/^82/));
    // The figures lead to the rows behind them.
    expect(
      card('Containers running').getByRole('link', {
        name: 'Containers running',
      }),
    ).toHaveAttribute('href', '/proxmox/guests?type=container');
    expect(
      card('Storage used').getByRole('link', { name: 'Storage used' }),
    ).toHaveAttribute('href', '/proxmox/storages');

    // The node that is not online comes first, and reports nothing.
    const nodes = screen.getAllByRole('group', { name: /^Node / });
    expect(nodes.map(node => node.getAttribute('aria-label'))).toEqual([
      'Node pve2 of Homelab',
      'Node pve1 of Homelab',
      'Node office1 of Office',
    ]);
    const offline = within(nodes[0]);
    expect(offline.getByText('offline')).toBeInTheDocument();
    expect(offline.queryByRole('meter')).not.toBeInTheDocument();
    expect(offline.getByText('1 of 2 running')).toBeInTheDocument();
    const online = within(nodes[1]);
    expect(online.getByText('online')).toBeInTheDocument();
    expect(online.getByRole('meter', { name: 'CPU' })).toHaveAttribute(
      'aria-valuetext',
      '50 % of 16 CPUs',
    );
    expect(
      online.getByRole('meter', { name: 'Root filesystem' }),
    ).toHaveAttribute('aria-valuetext', '80 % - 80 GiB of 100 GiB');
    expect(online.getByText('1 of 2 running')).toBeInTheDocument();
    expect(online.getByRole('link', { name: 'pve1' })).toHaveAttribute(
      'href',
      `${HOMELAB_PATH}/nodes/pve1`,
    );
    // Who uses the most: by cores and bytes in use, running guests only.
    const names = (title: string) =>
      within(screen.getByRole('group', { name: title }))
        .getAllByRole('listitem')
        .map(row => within(row).getByRole('link').textContent);
    expect(names('Most CPU in use')).toEqual(['web-proxy', 'web-01', 'files']);
    expect(names('Most memory in use')).toEqual([
      'files',
      'web-01',
      'web-proxy',
    ]);
    expect(
      within(screen.getByRole('group', { name: 'Most CPU in use' })).getByRole(
        'link',
        { name: 'web-01' },
      ),
    ).toHaveAttribute('href', `${HOMELAB_PATH}/guests/100`);

    // The overview is a summary of everything: nothing to filter.
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Nodes' }));
    expect(await rowNames()).toHaveLength(3);
  });

  it('says on the overview what needs attention, each part on its own', async () => {
    const finding = (kind: string) => ({ kind, message: 'x' });
    api.getReport.mockResolvedValue({
      generatedAt: '',
      warnings: [],
      findings: [
        finding('no-backup-job'),
        finding('oversized'),
        finding('no-backup-job'),
        finding('stale-backup'),
        finding('stale-backup'),
        finding('no-backup-job'),
      ],
    });
    api.getMaintenance.mockRejectedValue(new Error('pve1 timed out'));
    let answerCapacity: (value: object) => void = () => {};
    api.getCapacity.mockReturnValue(
      new Promise(resolve => {
        answerCapacity = resolve;
      }),
    );
    await renderPage('/proxmox/overview');

    const card = async (name: string) =>
      within(await screen.findByRole('group', { name }));
    const findings = await card('Report findings');
    expect(await findings.findByText('6')).toBeInTheDocument();
    expect(findings.getByText('3 × No backup job')).toBeInTheDocument();
    expect(findings.getByText('2 × No recent backup')).toBeInTheDocument();
    expect(findings.queryByText(/Oversized/)).not.toBeInTheDocument();
    expect(
      findings.getByRole('link', { name: 'Report findings' }),
    ).toHaveAttribute('href', '/proxmox/reports');

    // One part fails, one is still on its way: the rest is there.
    const nodes = await card('Nodes to maintain');
    expect(await nodes.findByText('could not be read')).toBeInTheDocument();
    expect(nodes.getByText('pve1 timed out')).toBeInTheDocument();
    const storages = await card('Storages running full');
    expect(storages.queryByText('All have room')).not.toBeInTheDocument();
    expect((await card('Nodes online')).getByText('2 / 3')).toBeInTheDocument();

    const soon = Date.now() / 1000 + 12 * 24 * 60 * 60;
    answerCapacity({
      generatedAt: '',
      instances: [],
      nodes: [],
      warnings: [],
      storages: [
        { storage: 'nfs', usage: { used: 95, total: 100 } },
        { storage: 'tank', usage: { used: 50, total: 100 }, fullAt: soon },
        { storage: 'local', usage: { used: 10, total: 100 } },
      ],
    });
    expect(await storages.findByText('2')).toBeInTheDocument();
    expect(storages.getByText('1 at 90 % or more')).toBeInTheDocument();
    expect(storages.getByText('1 full within 30 days')).toBeInTheDocument();
    expect(
      storages.getByRole('link', { name: 'Storages running full' }),
    ).toHaveAttribute('href', '/proxmox/capacity');

    // The refresh of the page reads the three again, and says when there is
    // nothing to do.
    api.getReport.mockResolvedValue({
      generatedAt: '',
      findings: [],
      warnings: [],
    });
    api.getMaintenance.mockResolvedValue({
      generatedAt: '',
      warnings: [],
      nodes: [
        { node: 'pve1', newerKernel: '6.8.12-10-pve', pendingUpdates: 3 },
        { node: 'pve2', pendingUpdates: 1 },
        { node: 'office1', pendingUpdates: 0 },
      ],
    });
    // The page read the inventory by itself so far: whatever the backend
    // had. Asking for it is asking for what Proxmox says now.
    expect(api.getInventory.mock.calls).toEqual([[undefined]]);
    await userEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(await findings.findByText('No findings')).toBeInTheDocument();
    expect(api.getInventory).toHaveBeenLastCalledWith({ fresh: true });
    expect(await nodes.findByText('2')).toBeInTheDocument();
    expect(nodes.getByText('1 node waits for a reboot')).toBeInTheDocument();
    expect(nodes.getByText('2 nodes have updates pending')).toBeInTheDocument();
    expect(api.getReport).toHaveBeenCalledTimes(2);
    expect(api.getCapacity).toHaveBeenCalledTimes(2);
  });

  it('shows on the overview how every instance is doing', async () => {
    api.getInventory.mockResolvedValue({
      ...inventory,
      instances: [
        ...inventory.instances,
        {
          ...inventory.instances[1],
          connectionTitle: 'Shop',
          instance: 'shop.example.com:8006',
          error: { name: 'Error', message: 'connect ETIMEDOUT' },
        },
      ],
    });
    api.getInstanceHealth.mockImplementation(async (instance: string) => {
      if (instance === HOMELAB) {
        return troubledCluster;
      }
      throw new Error('Your permission does not cover this instance');
    });
    await renderPage('/proxmox/overview');

    const card = async (name: string) =>
      within(await screen.findByRole('group', { name: `Instance ${name}` }));
    const homelab = await card('Homelab');
    expect(await homelab.findByText('critical')).toBeInTheDocument();
    expect(homelab.getByText('quorate')).toBeInTheDocument();
    expect(homelab.getByText('2 of 3 nodes online')).toBeInTheDocument();
    expect(homelab.getByText('offline: pve2')).toBeInTheDocument();
    expect(homelab.getByText('vm:100 on pve2: error')).toBeInTheDocument();
    expect(homelab.getByText('HEALTH_WARN')).toBeInTheDocument();
    // Updates are counted under "Needs attention".
    expect(homelab.queryByText('Updates')).not.toBeInTheDocument();
    expect(homelab.getByRole('link', { name: 'Homelab' })).toHaveAttribute(
      'href',
      HOMELAB_PATH,
    );

    // One refuses its health, one could not be read at all and is not asked.
    const office = await card('Office');
    expect(
      await office.findByText('Its health could not be read.'),
    ).toBeInTheDocument();
    expect(
      office.getByText('Your permission does not cover this instance'),
    ).toBeInTheDocument();
    const shop = await card('Shop');
    expect(
      shop.getByText('The instance could not be read.'),
    ).toBeInTheDocument();
    expect(shop.getByText('connect ETIMEDOUT')).toBeInTheDocument();
    expect(api.getInstanceHealth).toHaveBeenCalledTimes(2);
    expect(api.getInstanceHealth).not.toHaveBeenCalledWith(
      'shop.example.com:8006',
    );

    api.getInstanceHealth.mockResolvedValue(standaloneHealth);
    await userEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(
      await office.findByText('not needed, standalone node'),
    ).toBeInTheDocument();
    expect(await homelab.findByText('healthy')).toBeInTheDocument();
    expect(office.queryByText('Ceph')).not.toBeInTheDocument();
  });

  it('shows on the overview what could be read, and says what is missing', async () => {
    api.getInventory.mockResolvedValue({
      ...inventory,
      limited: true,
      instances: [
        inventory.instances[0],
        { ...inventory.instances[1], error: { message: 'timeout' } },
      ],
      nodes: inventory.nodes
        .slice(0, 2)
        .map(node => ({ ...node, cpu: undefined, memory: undefined })),
      storages: [],
      guests: inventory.guests.filter(guest => guest.instance === HOMELAB),
    });
    const page = await renderPage('/proxmox/overview');

    const card = async (name: string) =>
      within(await screen.findByRole('group', { name }));
    expect(
      (await card('Instances reachable')).getByText('1 / 2'),
    ).toBeInTheDocument();
    expect(
      (await card('Instances reachable')).getByText('1 not reachable'),
    ).toBeInTheDocument();
    // Nothing reported is not the same as nothing used.
    for (const name of ['CPU in use', 'Memory in use', 'Storage used']) {
      expect((await card(name)).getByText('unavailable')).toBeInTheDocument();
      expect((await card(name)).queryByRole('meter')).toBeNull();
    }
    expect(
      screen.getByText('Proxmox instance "Office" could not be read'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Your permissions cover a part of the Proxmox inventory/,
      ),
    ).toBeInTheDocument();
    page.unmount();

    api.getInventory.mockResolvedValue({
      instances: [],
      nodes: [],
      storages: [],
      guests: [],
    });
    await renderPage('/proxmox/overview');
    expect(
      await screen.findByText('No Proxmox instance is configured'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('opens the guests of all instances, with links to their pages and entities', async () => {
    await renderPage('/proxmox/guests');

    expect(await rowNames()).toEqual([
      'cache-01',
      'db-01',
      'debian-12template',
      'files',
      'web-01',
      'web-proxy',
    ]);
    expect(
      screen.getByRole('tab', {
        name: 'Virtual machines and containers',
        selected: true,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('6 guests')).toBeInTheDocument();
    expect(api.getInventory).toHaveBeenCalledTimes(1);

    // A guest with entities links to them; one without is marked.
    const web = screen.getByRole('row', { name: /web-01/ });
    // Running guests show their usage as bars, stopped ones what they may use.
    expect(within(web).getByRole('meter', { name: 'CPU' })).toHaveAttribute(
      'aria-valuetext',
      '12.5 % of 4 CPUs',
    );
    expect(within(web).getByRole('meter', { name: 'Memory' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
    const db = within(screen.getByRole('row', { name: /db-01/ }));
    expect(db.queryByRole('meter')).not.toBeInTheDocument();
    expect(db.getByText('8 CPUs')).toBeInTheDocument();
    expect(db.getByText('16 GiB')).toBeInTheDocument();
    expect(
      within(screen.getByRole('row', { name: /web-proxy/ })).getByRole(
        'meter',
        { name: 'Disk' },
      ),
    ).toHaveAttribute('aria-valuetext', '25 % - 2 GiB of 8 GiB');
    expect(within(web).getByRole('link', { name: 'web-01' })).toHaveAttribute(
      'href',
      `${HOMELAB_PATH}/guests/100`,
    );
    expect(within(web).getByRole('link', { name: /shop/ })).toHaveAttribute(
      'href',
      '/catalog/default/component/shop',
    );
    expect(within(web).getByRole('link', { name: 'pve1' })).toHaveAttribute(
      'href',
      `${HOMELAB_PATH}/nodes/pve1`,
    );
    const cache = screen.getByRole('row', { name: /cache-01/ });
    expect(within(cache).getByText('Not in catalog')).toBeInTheDocument();
    expect(within(cache).getByText('stopped')).toBeInTheDocument();

    // Guests that no backup job covers are set apart; a template and a guest
    // whose coverage is not known are neither flagged nor reassured.
    const backupJob = (name: RegExp) =>
      within(screen.getByRole('row', { name })).getAllByRole('gridcell')[
        screen
          .getAllByRole('columnheader')
          .findIndex(header => header.textContent?.startsWith('Backup job')) - 1
      ];
    expect(backupJob(/db-01/)).toHaveTextContent('none');
    expect(backupJob(/cache-01/)).toHaveTextContent('none');
    expect(backupJob(/web-01/)).toHaveTextContent('yes');
    expect(backupJob(/debian-12/)).toHaveTextContent('—');
    // Sorted by it, those without a job stand together at the top.
    await userEvent.click(
      screen.getByRole('columnheader', { name: /^Backup job/ }),
    );
    expect((await rowNames()).slice(0, 2).sort()).toEqual([
      'cache-01',
      'db-01',
    ]);

    // Sorting by another column, and back.
    await userEvent.click(screen.getByRole('columnheader', { name: /^ID/ }));
    expect((await rowNames())[5]).toBe('debian-12template');
    await userEvent.click(screen.getByRole('columnheader', { name: /^ID/ }));
    expect((await rowNames())[0]).toBe('debian-12template');
  });

  it('filters from the URL, keeps the filters between the lists, and clears them', async () => {
    await renderPage('/proxmox/guests?status=stopped&tag=prod');

    expect(await rowNames()).toEqual(['db-01']);
    expect(screen.getByText('1 of 6 guests')).toBeInTheDocument();

    // The status filter also applies to the nodes; none is "stopped".
    await userEvent.click(screen.getByRole('tab', { name: 'Nodes' }));
    expect(
      await screen.findByText('No node matches the filters.'),
    ).toBeInTheDocument();
    expect(screen.getByText('0 of 3 nodes')).toBeInTheDocument();

    await userEvent.click(
      screen.getAllByRole('button', { name: 'Clear filters' })[0],
    );
    expect(await rowNames()).toEqual(['office1', 'pve1', 'pve2']);
    expect(screen.getByText('3 nodes')).toBeInTheDocument();
    const pve2 = screen.getByRole('row', { name: /pve2/ });
    expect(within(pve2).getByText('offline')).toBeInTheDocument();
    // Usage as bars; an offline node has none.
    expect(within(pve2).queryByRole('meter')).not.toBeInTheDocument();
    const pve1 = within(screen.getByRole('row', { name: /pve1/ }));
    expect(pve1.getByRole('meter', { name: 'CPU' })).toHaveAttribute(
      'aria-valuetext',
      '50 % of 16 CPUs',
    );
    expect(pve1.getByRole('meter', { name: 'Memory' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
    const rootFs = pve1.getByRole('meter', { name: 'Root filesystem' });
    expect(rootFs).toHaveAttribute(
      'aria-valuetext',
      '80 % - 80 GiB of 100 GiB',
    );
    expect(rootFs).toHaveAttribute('data-level', 'warning');
    expect(
      within(pve2).getByText('0 virtual machines, 2 containers'),
    ).toBeInTheDocument();

    // Searching by text.
    await userEvent.type(screen.getByRole('searchbox'), 'off');
    expect(await screen.findByText('1 of 3 nodes')).toBeInTheDocument();
    expect(await rowNames()).toEqual(['office1']);

    await userEvent.click(screen.getByRole('tab', { name: 'Instances' }));
    expect(await rowNames()).toEqual([
      `Homelab${HOMELAB}`,
      'Officeoffice.example.com:8006',
    ]);
    const homelab = screen.getByRole('row', { name: /Homelab/ });
    expect(within(homelab).getByText('lab')).toBeInTheDocument();
    expect(within(homelab).getByText('1 of 2 online')).toBeInTheDocument();
    // The usage of the nodes together, and nearly full storage stands out.
    expect(within(homelab).getByRole('meter', { name: 'CPU' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
    const storage = within(homelab).getByRole('meter', { name: 'Storage' });
    expect(storage).toHaveAttribute(
      'aria-valuetext',
      '95 % - 950 GiB of 1000 GiB',
    );
    expect(storage).toHaveAttribute('data-level', 'danger');
    expect(
      within(screen.getByRole('row', { name: /Office/ })).queryByRole('meter'),
    ).not.toBeInTheDocument();
    expect(
      within(homelab).getByText('3 virtual machines, 2 containers'),
    ).toBeInTheDocument();
    // One inventory request served all three lists.
    expect(api.getInventory).toHaveBeenCalledTimes(1);
  });

  it('lists the guests of the teams of the user, from the filter and from the overview', async () => {
    await renderPage('/proxmox/guests?owner=mine');

    // Owned by the group of the user, or by the user.
    expect(await rowNames()).toEqual(['db-01', 'web-01', 'web-proxy']);
    await userEvent.click(screen.getByRole('button', { name: /Owner/ }));
    const options = within(await screen.findByRole('listbox'))
      .getAllByRole('option')
      .map(option => option.textContent);
    expect(options).toEqual([
      'My teams and me',
      'group:ops',
      'group:team-a',
      'user:jane',
    ]);
    await userEvent.keyboard('{Escape}');

    await userEvent.click(screen.getByRole('tab', { name: 'Overview' }));
    const card = within(
      await screen.findByRole('group', { name: 'Owned by my teams' }),
    );
    expect(card.getByText('2 / 3')).toBeInTheDocument();
    expect(
      card.getByRole('link', { name: 'Owned by my teams' }),
    ).toHaveAttribute('href', '/proxmox/guests?owner=mine');
  });

  it('lists the storages of all instances with how full they are', async () => {
    await renderPage('/proxmox/storages');

    // By name; the two local storages are told apart by their node.
    expect(await rowNames()).toEqual(['local', 'local', 'nfsshared', 'tank']);
    expect(screen.getByText('4 storages')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Storages' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    const nfs = within(screen.getByRole('row', { name: /nfs/ }));
    expect(nfs.getByRole('meter', { name: 'Storage' })).toHaveAttribute(
      'aria-valuenow',
      '90',
    );
    expect(nfs.getByText('921.6 GiB')).toBeInTheDocument();
    expect(nfs.getByText('of 1 TiB')).toBeInTheDocument();
    expect(nfs.getByText('images, rootdir')).toBeInTheDocument();
    expect(nfs.getByText('available')).toBeInTheDocument();
    expect(nfs.getByRole('link', { name: 'Homelab' })).toHaveAttribute(
      'href',
      HOMELAB_PATH,
    );
    // A shared storage belongs to no single node.
    expect(nfs.getByText('pve1, pve2')).toBeInTheDocument();
    expect(nfs.queryByRole('link', { name: /pve1/ })).not.toBeInTheDocument();

    const tank = within(screen.getByRole('row', { name: /tank/ }));
    expect(tank.getByRole('link', { name: 'office1' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/nodes\/office1$/),
    );
    expect(tank.getByText('zfspool')).toBeInTheDocument();

    // A storage that is not available has no bar that looks empty.
    const down = within(screen.getAllByRole('row', { name: /^local/ })[1]);
    expect(down.getByText('unknown')).toBeInTheDocument();
    expect(down.queryByRole('meter')).not.toBeInTheDocument();
    expect(down.getByText('unavailable')).toBeInTheDocument();

    // Fullest first; what reports no sizes comes last either way.
    const usage = screen.getByRole('columnheader', { name: /^Usage/ });
    await userEvent.click(usage);
    await userEvent.click(usage);
    expect((await rowNames()).slice(0, 3)).toEqual([
      'nfsshared',
      'tank',
      'local',
    ]);
  });

  it('filters the storages, a shared one with any of its nodes', async () => {
    await renderPage('/proxmox/storages?node=pve2');
    expect(await rowNames()).toEqual(['local', 'nfsshared']);
    expect(screen.getByText('2 of 4 storages')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'tape');
    expect(
      await screen.findByText('No storage matches the filters.'),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getAllByRole('button', { name: 'Clear filters' })[0],
    );
    expect(await rowNames()).toHaveLength(4);

    // A backend that does not list storages yet: empty, and nothing breaks.
    const { storages: _, ...older } = inventory;
    api.getInventory.mockResolvedValue(older);
    await userEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    expect(
      await screen.findByText('The Proxmox instances report no storages.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Nodes' }));
    expect(await rowNames()).toEqual(['office1', 'pve1', 'pve2']);
  });

  it('paginates long lists', async () => {
    api.getInventory.mockResolvedValue({
      ...inventory,
      guests: Array.from({ length: 45 }, (_, index) => ({
        ...inventory.guests[0],
        vmid: 1000 + index,
        name: `vm-${String(index).padStart(2, '0')}`,
      })),
    });
    await renderPage('/proxmox/guests');

    expect(await rowNames()).toHaveLength(20);
    expect((await rowNames())[0]).toBe('vm-00');
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect((await rowNames())[0]).toBe('vm-20');
  });

  it('shows what could not be read next to what could, refreshes on request, and offers a retry', async () => {
    api.getInventory.mockResolvedValue({
      ...inventory,
      instances: [
        inventory.instances[0],
        {
          ...inventory.instances[1],
          version: undefined,
          error: {
            name: 'AuthenticationError',
            message: 'Proxmox connection "Office" rejected the credentials',
          },
        },
      ],
      guests: inventory.guests.slice(0, 5),
      catalogError: 'The catalog could not be asked: catalog is down',
    });
    await renderPage('/proxmox/guests');

    expect(await rowNames()).toHaveLength(5);
    expect(
      screen.getByText('Proxmox instance "Office" could not be read'),
    ).toBeInTheDocument();
    expect(screen.getByText(/rejected the credentials/)).toBeInTheDocument();
    expect(
      screen.getByText('Catalog entities are not shown'),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Refresh Proxmox details' }),
    );
    expect(api.getInventory).toHaveBeenCalledTimes(2);
  });

  it('explains a failed inventory and offers a retry', async () => {
    api.getInventory.mockRejectedValueOnce(new Error('backend is down'));
    await renderPage('/proxmox/guests');
    expect(
      await screen.findByText('The Proxmox inventory could not be loaded'),
    ).toBeInTheDocument();
    expect(screen.getByText('backend is down')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await rowNames()).toHaveLength(6);
  });

  it('explains an empty configuration', async () => {
    api.getInventory.mockResolvedValue({
      instances: [],
      nodes: [],
      guests: [],
    });
    await renderPage('/proxmox/nodes');
    expect(
      await screen.findByText('No Proxmox instance is configured'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('shows the page of a guest, a node and an instance, also without an entity', async () => {
    api.getGuestDetails.mockResolvedValue({ ...runningVm, entityRefs: [] });
    const guest = await renderPage(`${HOMELAB_PATH}/guests/100`);

    expect(
      await screen.findByRole('heading', {
        name: `Virtual machine ${runningVm.name} (${runningVm.vmid})`,
      }),
    ).toBeInTheDocument();
    expect(api.getGuestDetails).toHaveBeenCalledWith(HOMELAB, 100);
    // The header carries the tags, the status and where the guest is.
    expect(screen.getByRole('link', { name: 'web' })).toHaveAttribute(
      'href',
      '/proxmox/guests?tag=web',
    );
    expect(screen.getByRole('link', { name: 'prod' })).toHaveAttribute(
      'href',
      '/proxmox/guests?tag=prod',
    );
    const header = within(
      document.querySelector<HTMLElement>('.bui-HeaderMetaRow')!,
    );
    expect(header.getByText('running')).toBeInTheDocument();
    expect(
      header.getByRole('link', { name: runningVm.connectionTitle }),
    ).toHaveAttribute('href', HOMELAB_PATH);
    expect(header.getByRole('link', { name: runningVm.node })).toHaveAttribute(
      'href',
      `${HOMELAB_PATH}/nodes/${runningVm.node}`,
    );
    // The graphs of the last hour, read by the address as well.
    expect(api.getGuestUsageHistory).toHaveBeenCalledWith(HOMELAB, 100, 'hour');
    expect(
      await screen.findByText('In 9.77 KiB/s, out 4.88 KiB/s'),
    ).toBeInTheDocument();
    expect(screen.getByText('Not in catalog')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Open in Proxmox VE/ }),
    ).toHaveAttribute('href', runningVm.webUrl);
    expect(screen.getByRole('link', { name: /Open console/ })).toHaveAttribute(
      'href',
      runningVm.consoleUrl,
    );
    // What the guest says about itself, read by the address as well.
    expect(await screen.findByText('web-01.example.com')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Guest system' }),
    ).toBeInTheDocument();
    expect(api.getGuestInfo).toHaveBeenCalledWith(HOMELAB, 100);
    expect(await screen.findByText('before-upgrade')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Backups' }),
    ).toBeInTheDocument();
    expect(api.getGuestProtection).toHaveBeenCalledWith(HOMELAB, 100);
    // What was done to it lately, and how that ended.
    expect(
      await screen.findByText('start failed: QEMU exited with code 1'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tasks' })).toBeInTheDocument();
    expect(api.getGuestTasks).toHaveBeenCalledWith(HOMELAB, 100, {
      errorsOnly: false,
    });
    expect(api.getNodeTasks).not.toHaveBeenCalled();
    // Breadcrumbs: the instance, the node, and the guest itself.
    expect(
      Array.from(document.querySelectorAll('a[rel="up"]')).map(link => [
        link.textContent,
        link.getAttribute('href'),
      ]),
    ).toEqual([
      [runningVm.connectionTitle, HOMELAB_PATH],
      [runningVm.node, `${HOMELAB_PATH}/nodes/${runningVm.node}`],
      [
        `Virtual machine ${runningVm.name} (${runningVm.vmid})`,
        `${HOMELAB_PATH}/guests/100`,
      ],
    ]);
    // A longer timeframe is read by the address as well.
    await userEvent.click(screen.getByRole('radio', { name: 'Month' }));
    expect(api.getGuestUsageHistory).toHaveBeenLastCalledWith(
      HOMELAB,
      100,
      'month',
    );
    guest.unmount();

    api.getNodeDetails.mockResolvedValue({
      ...onlineNode,
      entityRefs: ['resource:default/pve1'],
    });
    const node = await renderPage(`${HOMELAB_PATH}/nodes/pve1`);
    expect(
      await screen.findByRole('heading', { name: /^Node / }),
    ).toBeInTheDocument();
    expect(api.getNodeDetails).toHaveBeenCalledWith(HOMELAB, 'pve1');
    const nodeHeader = within(
      document.querySelector<HTMLElement>('.bui-HeaderMetaRow')!,
    );
    expect(nodeHeader.getByText('online')).toBeInTheDocument();
    expect(
      nodeHeader.getByRole('link', { name: onlineNode.connectionTitle }),
    ).toHaveAttribute('href', HOMELAB_PATH);
    expect(nodeHeader.queryByText('Node')).not.toBeInTheDocument();
    expect(api.getNodeUsageHistory).toHaveBeenCalledWith(
      HOMELAB,
      'pve1',
      'hour',
    );
    expect(await screen.findByRole('heading', { name: 'Load' })).toBeVisible();
    expect(
      document.querySelector('a[href="/catalog/default/resource/pve1"]'),
    ).toHaveTextContent('pve1');
    expect(
      await screen.findByText("bridge 'vmbr0' does not exist"),
    ).toBeInTheDocument();
    expect(api.getNodeTasks).toHaveBeenCalledWith(HOMELAB, 'pve1', {
      errorsOnly: false,
    });
    // Its guests link to their own pages.
    const firstGuest = onlineNode.guests[0];
    expect(screen.getByRole('link', { name: firstGuest.name })).toHaveAttribute(
      'href',
      `${HOMELAB_PATH}/guests/${firstGuest.vmid}`,
    );
    node.unmount();

    api.getInstanceDetails.mockResolvedValue(cluster);
    const instance = await renderPage(HOMELAB_PATH);
    expect(
      await screen.findByRole('heading', { name: /^Instance|^Cluster/ }),
    ).toBeInTheDocument();
    expect(api.getInstanceDetails).toHaveBeenCalledWith(HOMELAB);
    expect(screen.getByText('available')).toBeInTheDocument();
    expect(api.getInstanceUsageHistory).toHaveBeenCalledWith(HOMELAB, 'hour');
    expect(
      await screen.findByText('The graphs do not include all nodes'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: cluster.nodes[0].node }),
    ).toHaveAttribute('href', `${HOMELAB_PATH}/nodes/${cluster.nodes[0].node}`);
    // Its health, read by the address as well.
    expect(await screen.findByText('healthy')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Health' })).toBeInTheDocument();
    expect(api.getInstanceHealth).toHaveBeenCalledWith(HOMELAB);
    // A longer timeframe is read by the address as well.
    await userEvent.click(screen.getByRole('radio', { name: 'Year' }));
    expect(api.getInstanceUsageHistory).toHaveBeenLastCalledWith(
      HOMELAB,
      'year',
    );
    instance.unmount();

    // A resource that does not exist, and a page that does not exist.
    api.getGuestDetails.mockRejectedValue(
      new Error('Proxmox connection "Homelab" has no guest 555'),
    );
    const missing = await renderPage(`${HOMELAB_PATH}/guests/555`);
    expect(
      await screen.findByText(
        'This Proxmox virtual machine or container could not be loaded',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/has no guest 555/)).toBeInTheDocument();
    missing.unmount();

    await renderPage('/proxmox/nope');
    expect(
      await screen.findByText('There is no such Proxmox page'),
    ).toBeInTheDocument();
  });
});

describe('sortRows', () => {
  it('changes the power state of a guest from its page', async () => {
    api.getGuestDetails.mockResolvedValue({ ...runningVm, entityRefs: [] });
    api.setGuestPower.mockResolvedValue({
      action: 'reboot',
      type: 'vm',
      vmid: 100,
      node: 'pve1',
      taskId: 'UPID:pve1:1:2:3:qmreboot:100:root@pam:',
      finished: false,
    });
    const guest = await renderPage(`${HOMELAB_PATH}/guests/100`);

    await userEvent.click(await screen.findByRole('button', { name: 'Power' }));
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Reboot' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Reboot' }),
    );

    expect(
      await screen.findByText('The reboot of web-01 (100) was requested'),
    ).toBeInTheDocument();
    expect(api.setGuestPower).toHaveBeenCalledWith(HOMELAB, 100, 'reboot');
    guest.unmount();

    // A node has nothing to start or stop here.
    api.getNodeDetails.mockResolvedValue({ ...onlineNode, entityRefs: [] });
    await renderPage(`${HOMELAB_PATH}/nodes/pve1`);
    expect(
      await screen.findByRole('heading', { name: 'Node pve1' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Power' })).toBeNull();
  });

  it('sorts numbers and text in both directions, with missing values last', () => {
    const rows = [{ v: 10 }, { v: undefined }, { v: 2 }];
    const value = (row: { v?: number | string }) => row.v;
    expect(sortRows(rows, value, 'ascending').map(value)).toEqual([
      2,
      10,
      undefined,
    ]);
    expect(sortRows(rows, value, 'descending').map(value)).toEqual([
      10,
      2,
      undefined,
    ]);
    expect(
      sortRows(
        [{ v: 'vm-10' }, { v: 'Vm-2' }, { v: 'a' }],
        value,
        'ascending',
      ).map(value),
    ).toEqual(['a', 'Vm-2', 'vm-10']);
  });
});
