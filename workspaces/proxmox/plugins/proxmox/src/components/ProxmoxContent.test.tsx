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

import { renderInTestApp } from '@backstage/frontend-test-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  annotatedEntity,
  cluster,
  emptyGroup,
  idGroup,
  shopGroup,
  offlineNode,
  onlineNode,
  runningVm,
  stoppedContainer,
  templateVm,
} from '../__fixtures__/details';
import { protectedGuest, unprotectedGuest } from '../__fixtures__/protection';
import { agentDisabledInfo, vmGuestInfo } from '../__fixtures__/guestInfo';
import { healthyCluster, troubledCluster } from '../__fixtures__/health';
import { failedGuestTasks, guestTasks, nodeTasks } from '../__fixtures__/tasks';
import {
  groupHistory,
  guestHistory,
  stoppedHistory,
} from '../__fixtures__/usage';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { ProxmoxContent } from './ProxmoxContent';

const getEntityDetails = jest.fn();
const getEntityUsageHistory = jest.fn();
const getEntityGuestDetails = jest.fn();
const getEntityGuestUsageHistory = jest.fn();
const setEntityGuestPower = jest.fn();
const getEntityGuestInfo = jest.fn();
const getEntityGuestProtection = jest.fn();
const getEntityTasks = jest.fn();
const getEntityHealth = jest.fn();

const getAccess = jest.fn();

/**
 * @param denied - the permissions the user does not have; the backend is
 * not asked what the user may do when left out
 */
function renderContent(route?: string, denied?: string[]) {
  getAccess.mockReset().mockResolvedValue({
    permissions: Object.fromEntries(
      (denied ?? []).map(name => [name, 'denied']),
    ),
  });
  return renderInTestApp(
    <EntityProvider entity={annotatedEntity}>
      <ProxmoxContent />
    </EntityProvider>,
    {
      apis: [
        [
          proxmoxApiRef,
          {
            getEntityDetails,
            getEntityUsageHistory,
            getEntityGuestDetails,
            getEntityGuestUsageHistory,
            setEntityGuestPower,
            getEntityGuestInfo,
            getEntityGuestProtection,
            getEntityTasks,
            getEntityHealth,
            ...(denied ? { getAccess } : {}),
          },
        ],
      ],
      ...(route ? { initialRouteEntries: [route] } : {}),
    },
  );
}

/** The card with the given title. */
function card(title: string): HTMLElement {
  return screen
    .getByRole('heading', { name: title })
    .closest('.bui-Card') as HTMLElement;
}

/** The value shown next to a label inside a card. */
function valueOf(title: string, label: string): HTMLElement {
  return within(card(title))
    .getByText(label, { selector: 'dt' })
    .closest('div')!.nextElementSibling as HTMLElement;
}

/** The cell texts of the body rows of the table inside a card. */
function rowsOf(title: string): string[][] {
  return within(card(title))
    .getAllByRole('row')
    .slice(1)
    .map(row => Array.from(row.children, cell => cell.textContent ?? ''));
}

describe('ProxmoxContent', () => {
  beforeEach(() => {
    getEntityDetails.mockReset();
    getEntityUsageHistory.mockReset().mockResolvedValue(guestHistory);
    getEntityGuestDetails.mockReset();
    getEntityGuestUsageHistory.mockReset().mockResolvedValue(guestHistory);
    setEntityGuestPower.mockReset();
    getEntityGuestInfo.mockReset().mockResolvedValue(vmGuestInfo);
    getEntityGuestProtection.mockReset().mockResolvedValue(protectedGuest);
    getEntityHealth.mockReset().mockResolvedValue(healthyCluster);
    getEntityTasks
      .mockReset()
      .mockImplementation(async (_ref, options) =>
        options?.errorsOnly ? failedGuestTasks : guestTasks,
      );
  });

  it('shows everything about a virtual machine', async () => {
    getEntityDetails.mockResolvedValue(runningVm);
    renderContent();

    expect(
      await screen.findByRole('heading', {
        name: 'Virtual machine web-01 (100)',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Open in Proxmox VE/ }),
    ).toHaveAttribute('href', runningVm.webUrl);
    expect(screen.getByRole('link', { name: /Open console/ })).toHaveAttribute(
      'href',
      runningVm.consoleUrl,
    );

    expect(valueOf('Status', 'Status')).toHaveTextContent('running');
    expect(valueOf('Status', 'Node')).toHaveTextContent('pve1');
    expect(valueOf('Status', 'CPU')).toHaveTextContent('12.5 % of 4 CPUs');
    expect(valueOf('Status', 'Memory')).toHaveTextContent(
      '25 % - 1 GiB of 4 GiB',
    );
    expect(valueOf('Status', 'Uptime')).toHaveTextContent('2d 3h 4m');
    expect(valueOf('Status', 'Network')).toHaveTextContent(
      '3 MiB in, 1 MiB out',
    );
    expect(valueOf('Status', 'Disk I/O')).toHaveTextContent(
      '2 GiB read, 512 MiB written',
    );
    expect(valueOf('Status', 'High availability')).toHaveTextContent('started');
    expect(valueOf('Status', 'Tags')).toHaveTextContent('web, prod');
    expect(
      within(valueOf('Status', 'Memory')).getByRole('meter', {
        name: 'Memory',
      }),
    ).toHaveAttribute('aria-valuenow', '25');

    // The usage graphs, opened with the last hour of history.
    expect(getEntityUsageHistory).toHaveBeenCalledWith(
      'component:default/shop',
      'hour',
    );
    const usage = within(await screen.findByRole('region', { name: 'Usage' }));
    expect(
      usage.getAllByRole('heading').map(heading => heading.textContent),
    ).toEqual(['CPU', 'Memory', 'Network', 'Disk I/O', 'Disk usage']);
    expect(
      await usage.findByText('In 9.77 KiB/s, out 4.88 KiB/s'),
    ).toBeInTheDocument();

    expect(valueOf('Settings', 'Cores')).toHaveTextContent('4');
    expect(valueOf('Settings', 'Memory')).toHaveTextContent('4096 MiB');
    expect(valueOf('Settings', 'Start at boot')).toHaveTextContent('Yes');

    // Both disks, with storage and size.
    expect(rowsOf('Disks')).toEqual([
      ['scsi0', 'local-lvm', 'vm-100-disk-0', '32G', 'iothread=1'],
      ['scsi1', 'tank', 'vm-100-disk-1', '500G', '—'],
    ]);
    // The network device with model, MAC address and bridge.
    expect(rowsOf('Network devices')).toEqual([
      ['net0', 'virtio', 'BC:24:11:44:BF:F0', 'vmbr0VLAN 20', 'Yes', '—'],
    ]);

    // Every key, including the ones without a dedicated place.
    const configuration = rowsOf('All configuration');
    expect(configuration).toHaveLength(Object.keys(runningVm.config).length);
    expect(configuration).toContainEqual([
      'smbios1',
      'uuid=1086e32f-9670-450c-b683-421089252b4d',
    ]);
    expect(configuration).toContainEqual([
      'vmgenid',
      '73faaf09-2937-4f5e-a550-9e46add1cc3d',
    ]);
    expect(configuration).toContainEqual([
      'scsi0',
      'local-lvm:vm-100-disk-0,iothread=1,size=32G',
    ]);
  });

  it('shows a container with its mount points, and marks a template', async () => {
    getEntityDetails.mockResolvedValue(stoppedContainer);
    // What Proxmox records for a guest that does not run: nothing to draw.
    getEntityUsageHistory.mockResolvedValue(stoppedHistory);
    const { unmount } = renderContent();

    expect(
      await screen.findByRole('heading', { name: 'Container cache-01 (201)' }),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('stopped');
    expect(valueOf('Status', 'CPU')).toHaveTextContent(/^1 CPU$/);
    expect(valueOf('Status', 'Memory')).toHaveTextContent(/^512 MiB$/);
    // Stopped: what the container may use, without bars.
    expect(valueOf('Status', 'Swap')).toHaveTextContent(/^256 MiB$/);
    expect(valueOf('Status', 'Disk')).toHaveTextContent(/^4 GiB$/);
    expect(within(card('Status')).queryByRole('meter')).not.toBeInTheDocument();
    expect(
      await screen.findAllByText(
        'There is no usage data while the container is stopped.',
      ),
    ).toHaveLength(5);
    // Nothing runs, so there is no uptime or traffic to show.
    expect(
      within(card('Status')).queryByText('Uptime', { selector: 'dt' }),
    ).not.toBeInTheDocument();
    expect(
      within(card('Status')).queryByText('Network', { selector: 'dt' }),
    ).not.toBeInTheDocument();

    expect(valueOf('Settings', 'Hostname')).toHaveTextContent('cache-01');
    expect(valueOf('Settings', 'Unprivileged')).toHaveTextContent('Yes');
    expect(rowsOf('Mount points')).toEqual([
      ['mp0/var/lib/data', 'tank', 'subvol-201-disk-1', '8G', '—'],
      ['rootfs/', 'local', '201/vm-201-disk-0.raw', '4G', '—'],
    ]);
    expect(rowsOf('Network devices')).toEqual([
      ['net0eth0', 'veth', 'BC:24:11:00:02:01', 'vmbr0', 'dhcp', 'No', '—'],
    ]);
    unmount();

    getEntityDetails.mockResolvedValue(templateVm);
    renderContent();
    expect(
      await screen.findByRole('heading', {
        name: 'Virtual machine debian-12 (900)',
      }),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('stopped');
    expect(valueOf('Status', 'Status')).toHaveTextContent('template');
    expect(within(card('Disks')).getByText('No disks.')).toBeInTheDocument();
    expect(
      within(card('Network devices')).getByText('No network devices.'),
    ).toBeInTheDocument();
  });

  it('shows a node with its guests, and an offline node without invented figures', async () => {
    getEntityDetails.mockResolvedValue(onlineNode);
    const { unmount } = renderContent();

    expect(
      await screen.findByRole('heading', { name: 'Node pve1' }),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('online');
    expect(valueOf('Status', 'Proxmox VE version')).toHaveTextContent(
      'pve-manager/8.4.1/abc',
    );
    expect(valueOf('Status', 'Kernel')).toHaveTextContent('6.8.12-1-pve');
    expect(valueOf('Status', 'CPU model')).toHaveTextContent(
      'AMD EPYC 7302P (1 socket)',
    );
    expect(valueOf('Status', 'CPU')).toHaveTextContent('50 % of 16 CPUs');
    expect(valueOf('Status', 'Memory')).toHaveTextContent(
      '25 % - 16 GiB of 64 GiB',
    );
    expect(valueOf('Status', 'Swap')).toHaveTextContent('0 % - 0 B of 8 GiB');
    expect(valueOf('Status', 'Root filesystem')).toHaveTextContent(
      '10 % - 10 GiB of 100 GiB',
    );
    expect(valueOf('Status', 'Load average')).toHaveTextContent(
      '0.50, 0.25, 0.10',
    );
    expect(valueOf('Status', 'Uptime')).toHaveTextContent('1d 0h 0m');

    expect(rowsOf('Guests (2 virtual machines, 1 container)')).toEqual([
      [
        '100',
        'web-01',
        'Virtual machine',
        'running',
        '12.5 %',
        '25 %',
        'web, prod',
      ],
      // Stopped guests use nothing, so only what they may use is shown.
      [
        '900',
        'debian-12template',
        'Virtual machine',
        'stopped',
        '2 CPUs',
        '2 GiB',
        '—',
      ],
      ['201', 'cache-01', 'Container', 'stopped', '1 CPU', '512 MiB', 'cache'],
    ]);
    unmount();

    getEntityDetails.mockResolvedValue(offlineNode);
    renderContent();
    expect(
      await screen.findByRole('heading', { name: 'Node pve2' }),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('offline');
    for (const label of [
      'Proxmox VE version',
      'CPU',
      'Memory',
      'Swap',
      'Root filesystem',
      'Load average',
      'Uptime',
    ]) {
      expect(valueOf('Status', label)).toHaveTextContent(/^unavailable$/);
    }
    expect(rowsOf('Guests (0 virtual machines, 1 container)')).toEqual([
      ['201', 'cache-01', 'Container', 'stopped', '1 CPU', '512 MiB', 'cache'],
    ]);
  });

  it('shows an instance with its nodes', async () => {
    getEntityDetails.mockResolvedValue(cluster);
    const { unmount } = renderContent();

    expect(
      await screen.findByRole('heading', {
        name: 'Proxmox VE instance Homelab',
      }),
    ).toBeInTheDocument();
    expect(valueOf('Instance', 'Connection')).toHaveTextContent('Homelab');
    expect(valueOf('Instance', 'Address')).toHaveTextContent(
      'pve.example.com:8006',
    );
    expect(valueOf('Instance', 'Proxmox VE version')).toHaveTextContent(
      '8.4.1',
    );
    expect(valueOf('Instance', 'Cluster')).toHaveTextContent('lab');
    expect(valueOf('Instance', 'Nodes')).toHaveTextContent('3 nodes, 2 online');
    expect(valueOf('Instance', 'Guests')).toHaveTextContent(
      '5 virtual machines, 1 container',
    );
    expect(rowsOf('Nodes')).toEqual([
      ['pve1', 'online', '50 %', '25 %', '80 %', '1d 0h 0m'],
      ['pve2', 'online', '25 %', '25 %', 'unavailable', '1h 0m'],
      [
        'pve3',
        'offline',
        'unavailable',
        'unavailable',
        'unavailable',
        'unavailable',
      ],
    ]);
    unmount();

    getEntityDetails.mockResolvedValue({
      ...cluster,
      clusterName: undefined,
      nodes: [cluster.nodes[0]],
    });
    renderContent();
    expect(
      await screen.findByRole('heading', {
        name: 'Proxmox VE instance Homelab',
      }),
    ).toBeInTheDocument();
    expect(valueOf('Instance', 'Cluster')).toHaveTextContent('Standalone node');
    expect(valueOf('Instance', 'Nodes')).toHaveTextContent('1 node, 1 online');
  });

  it('keeps reading while open, and survives a history that cannot be read', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    try {
      getEntityDetails.mockResolvedValue(runningVm);
      getEntityUsageHistory
        .mockRejectedValueOnce(new Error('rrd is not available'))
        .mockResolvedValue(guestHistory);
      renderContent();

      // The failure stays inside the usage section.
      expect(
        await screen.findByText('The usage history could not be loaded'),
      ).toBeInTheDocument();
      expect(screen.getByText('rrd is not available')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Status' })).toBeVisible();
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeVisible();
      expect(
        screen.queryByText('The Proxmox details could not be loaded'),
      ).not.toBeInTheDocument();

      // The details are read again every five seconds, the history is not.
      expect(getEntityDetails).toHaveBeenCalledTimes(1);
      await act(async () => jest.advanceTimersByTime(5000));
      expect(getEntityDetails).toHaveBeenCalledTimes(2);
      await act(async () => jest.advanceTimersByTime(5000));
      expect(getEntityDetails).toHaveBeenCalledTimes(3);
      expect(getEntityUsageHistory).toHaveBeenCalledTimes(1);

      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(
        await screen.findByText('In 9.77 KiB/s, out 4.88 KiB/s'),
      ).toBeInTheDocument();
      expect(
        screen.queryByText('The usage history could not be loaded'),
      ).not.toBeInTheDocument();
      expect(getEntityUsageHistory).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows a placeholder, then an error with a retry that recovers', async () => {
    let fail!: (error: Error) => void;
    getEntityDetails
      .mockReturnValueOnce(new Promise((_, reject) => (fail = reject)))
      .mockResolvedValueOnce(runningVm);
    renderContent();

    expect(
      await screen.findByRole('progressbar', {
        name: 'Loading Proxmox details',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Proxmox' }),
    ).toBeInTheDocument();

    fail(new Error('Proxmox connection "Homelab" could not be reached'));
    expect(
      await screen.findByText('The Proxmox details could not be loaded'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Proxmox connection "Homelab" could not be reached'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Refresh Proxmox details' }),
    );
    expect(
      await screen.findByRole('heading', {
        name: 'Virtual machine web-01 (100)',
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('The Proxmox details could not be loaded'),
    ).not.toBeInTheDocument();
  });

  it('shows a group of guests with what they use together', async () => {
    getEntityDetails.mockResolvedValue(shopGroup);
    getEntityUsageHistory.mockResolvedValue(groupHistory);
    const { unmount } = renderContent();

    expect(
      await screen.findByRole('heading', { name: 'Guests tagged shop' }),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Guests')).toHaveTextContent(
      '3 guests, 2 running',
    );
    expect(valueOf('Status', 'CPU')).toHaveTextContent('37.5 % of 6 CPUs');
    expect(valueOf('Status', 'Memory')).toHaveTextContent(
      '30 % - 1.5 GiB of 5 GiB',
    );

    // The graphs of the group: what adds up, and who is not in them.
    const usage = await screen.findByRole('region', { name: 'Usage' });
    expect(
      within(usage)
        .getAllByRole('heading')
        .map(heading => heading.textContent),
    ).toEqual(['CPU', 'Memory', 'Network', 'Disk I/O']);
    expect(
      await within(usage).findByText('The graphs do not include all guests'),
    ).toBeInTheDocument();
    expect(
      within(usage).getByText('No usage history could be read for: 102'),
    ).toBeInTheDocument();

    expect(rowsOf('Guests (3)')).toEqual([
      [
        '101',
        'web-01',
        'Virtual machine',
        'running',
        'pve1',
        '50 %',
        '50 %',
        'shop, web',
      ],
      [
        '102',
        'db-01',
        'Virtual machine',
        'stopped',
        'pve2',
        '2 CPUs',
        '2 GiB',
        'shop, db',
      ],
      ['201', '201', 'Container', 'running', 'pve1', '25 %', '50 %', 'shop'],
    ]);
    // Each guest opens inside the tab.
    expect(screen.getByRole('link', { name: 'db-01' })).toHaveAttribute(
      'href',
      '/?vmid=102',
    );
    expect(getEntityGuestDetails).not.toHaveBeenCalled();
    unmount();

    getEntityDetails.mockResolvedValue(idGroup);
    const ids = renderContent();
    expect(
      await screen.findByRole('heading', { name: 'Guests 102, 998, 999' }),
    ).toBeInTheDocument();
    expect(
      within(card('Status')).getByText('Guests 998, 999 were not found'),
    ).toBeInTheDocument();
    expect(rowsOf('Guests (1)')).toHaveLength(1);
    ids.unmount();

    // Nothing matches: an explanation, and nothing that would be empty.
    getEntityDetails.mockResolvedValue(emptyGroup);
    renderContent();
    expect(
      await screen.findByText(
        'No virtual machine or container is tagged shop or db in pool pool-prod on Homelab.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Usage' })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('opens a guest of a group by the address, with the way back', async () => {
    getEntityGuestDetails.mockResolvedValue(runningVm);
    const { unmount } = renderContent('/?vmid=100');

    expect(
      await screen.findByRole('heading', {
        name: 'Virtual machine web-01 (100)',
      }),
    ).toBeInTheDocument();
    expect(getEntityGuestDetails).toHaveBeenCalledWith(
      'component:default/shop',
      100,
    );
    expect(getEntityGuestUsageHistory).toHaveBeenCalledWith(
      'component:default/shop',
      100,
      'hour',
    );
    // The group itself is not read while one of its guests is open.
    expect(getEntityDetails).not.toHaveBeenCalled();
    expect(getEntityUsageHistory).not.toHaveBeenCalled();

    expect(screen.getByRole('link', { name: /Open console/ })).toHaveAttribute(
      'href',
      runningVm.consoleUrl,
    );
    expect(valueOf('Status', 'Status')).toHaveTextContent('running');
    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('region', { name: 'Usage' }),
    ).toBeInTheDocument();
    // The member is asked about itself and its backups through the entity.
    expect(await screen.findByText('before-upgrade')).toBeInTheDocument();
    expect(getEntityGuestProtection).toHaveBeenCalledWith(
      'component:default/shop',
      100,
    );
    expect(await screen.findByText('web-01.example.com')).toBeInTheDocument();
    expect(getEntityGuestInfo).toHaveBeenCalledWith(
      'component:default/shop',
      100,
    );
    expect(
      screen.getByRole('link', { name: 'All guests of this entity' }),
    ).toHaveAttribute('href', '/');
    unmount();

    // A guest that left the group, or never was in it.
    getEntityGuestDetails.mockRejectedValue(
      Object.assign(new Error('Request failed with 404'), {
        response: { status: 404 },
        body: {
          error: {
            message:
              'The entity "component:default/shop" does not refer to a group of guests that includes the id 300',
          },
        },
      }),
    );
    const gone = renderContent('/?vmid=300');
    expect(
      await screen.findByText('Guest 300 is not part of this entity'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'The entity "component:default/shop" does not refer to a group of guests that includes the id 300',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'All guests of this entity' }),
    ).toBeInTheDocument();
    gone.unmount();

    // Anything but an id shows the entity itself.
    getEntityDetails.mockResolvedValue(shopGroup);
    getEntityGuestDetails.mockClear();
    renderContent('/?vmid=abc');
    expect(
      await screen.findByRole('heading', { name: 'Guests tagged shop' }),
    ).toBeInTheDocument();
    expect(getEntityGuestDetails).not.toHaveBeenCalled();
  });

  it('changes the power state of its guest, or of the opened guest of a group', async () => {
    setEntityGuestPower.mockResolvedValue({
      action: 'shutdown',
      type: 'vm',
      vmid: 100,
      node: 'pve1',
      taskId: '',
      finished: true,
    });
    const shutDown = async () => {
      await userEvent.click(
        await screen.findByRole('button', { name: 'Power' }),
      );
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Shut down' }),
      );
      const dialog = await screen.findByRole('dialog');
      await userEvent.click(
        within(dialog).getByRole('button', { name: 'Shut down' }),
      );
      expect(
        await screen.findByText('web-01 (100) was shut down'),
      ).toBeInTheDocument();
    };

    getEntityDetails.mockResolvedValue(runningVm);
    const single = renderContent();
    await shutDown();
    expect(setEntityGuestPower).toHaveBeenLastCalledWith(
      'component:default/shop',
      'shutdown',
    );
    single.unmount();

    getEntityGuestDetails.mockResolvedValue(runningVm);
    const member = renderContent('/?vmid=100');
    await shutDown();
    expect(setEntityGuestPower).toHaveBeenLastCalledWith(
      'component:default/shop',
      'shutdown',
      100,
    );
    member.unmount();

    // A group as a whole, a node and an instance have no power menu.
    getEntityDetails.mockResolvedValue(shopGroup);
    renderContent();
    expect(
      await screen.findByRole('heading', { name: 'Guests tagged shop' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Power' })).toBeNull();
  });

  it('shows the guest system of a guest, and of nothing else', async () => {
    getEntityDetails.mockResolvedValue(runningVm);
    const vm = renderContent();
    expect(
      await screen.findByRole('heading', { name: 'Guest system' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('web-01.example.com')).toBeInTheDocument();
    expect(valueOf('Guest system', 'Operating system')).toHaveTextContent(
      'Debian GNU/Linux 12 (bookworm)',
    );
    expect(valueOf('Guest system', 'Kernel')).toHaveTextContent(
      '6.1.0-18-amd64',
    );
    expect(screen.getByRole('rowheader', { name: 'eth0' })).toBeInTheDocument();
    expect(getEntityGuestInfo).toHaveBeenCalledWith('component:default/shop');
    vm.unmount();

    // The reason for nothing; the rest of the view is not affected.
    getEntityGuestInfo.mockResolvedValue(agentDisabledInfo);
    const disabled = renderContent();
    expect(
      await screen.findByText(/The QEMU guest agent is not enabled for web-01/),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('running');
    disabled.unmount();

    getEntityGuestInfo.mockRejectedValue(new Error('gateway timeout'));
    const failed = renderContent();
    expect(
      await screen.findByText(
        'The guest system could not be read: gateway timeout',
      ),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('running');
    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument();
    failed.unmount();

    getEntityGuestInfo.mockClear();
    for (const details of [onlineNode, cluster, shopGroup]) {
      getEntityDetails.mockResolvedValue(details);
      const view = renderContent();
      expect(await screen.findByText('Connection')).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Guest system' }),
      ).not.toBeInTheDocument();
      view.unmount();
    }
    expect(getEntityGuestInfo).not.toHaveBeenCalled();
  });

  it('shows the snapshots and backups of a guest, and of nothing else', async () => {
    getEntityDetails.mockResolvedValue(runningVm);
    const vm = renderContent();
    expect(await screen.findByText('before-upgrade')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Snapshots' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Backups' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('A backup job covers this virtual machine.'),
    ).toBeInTheDocument();
    expect(getEntityGuestProtection).toHaveBeenCalledWith(
      'component:default/shop',
    );
    vm.unmount();

    // A stopped guest has them as well, and here a warning.
    getEntityDetails.mockResolvedValue(stoppedContainer);
    getEntityGuestProtection.mockResolvedValue(unprotectedGuest);
    const stopped = renderContent();
    expect(
      await screen.findByText('No backup job covers this container.'),
    ).toBeInTheDocument();
    expect(screen.getByText('No snapshots.')).toBeInTheDocument();
    stopped.unmount();

    // A failure stays in its cards.
    getEntityDetails.mockResolvedValue(runningVm);
    getEntityGuestProtection.mockRejectedValue(new Error('gateway timeout'));
    const failed = renderContent();
    expect(
      await screen.findAllByText(
        'The snapshots and backups could not be read: gateway timeout',
      ),
    ).toHaveLength(2);
    expect(valueOf('Status', 'Status')).toHaveTextContent('running');
    expect(await screen.findByText('web-01.example.com')).toBeInTheDocument();
    failed.unmount();

    getEntityGuestProtection.mockClear();
    for (const details of [onlineNode, cluster, shopGroup]) {
      getEntityDetails.mockResolvedValue(details);
      const view = renderContent();
      expect(await screen.findByText('Connection')).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Backups' }),
      ).not.toBeInTheDocument();
      view.unmount();
    }
    expect(getEntityGuestProtection).not.toHaveBeenCalled();
  });

  it('shows the recent tasks of a guest, a group member and a node, and of nothing else', async () => {
    const START_FAILED = 'start failed: QEMU exited with code 1';
    getEntityDetails.mockResolvedValue(runningVm);
    const vm = renderContent();
    expect(await screen.findByText(START_FAILED)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tasks' })).toBeInTheDocument();
    expect(getEntityTasks).toHaveBeenCalledWith('component:default/shop', {
      errorsOnly: false,
    });
    expect(screen.getByText('WARNINGS: 2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('switch', { name: 'Failed only' }));
    // The card reads again, and lists what comes back.
    expect(await screen.findByText(START_FAILED)).toBeInTheDocument();
    expect(screen.queryByText('WARNINGS: 2')).not.toBeInTheDocument();
    expect(getEntityTasks).toHaveBeenLastCalledWith('component:default/shop', {
      errorsOnly: true,
    });
    vm.unmount();

    // A failure stays in its card.
    getEntityTasks.mockReset().mockRejectedValue(new Error('gateway timeout'));
    const failed = renderContent();
    expect(
      await screen.findByText('The tasks could not be read: gateway timeout'),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('running');
    expect(await screen.findByText('before-upgrade')).toBeInTheDocument();
    failed.unmount();

    // A guest of a group is asked about through the entity.
    getEntityTasks.mockReset().mockResolvedValue(guestTasks);
    getEntityGuestDetails.mockResolvedValue(runningVm);
    const member = renderContent('/?vmid=100');
    expect(await screen.findByText(START_FAILED)).toBeInTheDocument();
    expect(getEntityTasks).toHaveBeenCalledWith('component:default/shop', {
      vmid: 100,
      errorsOnly: false,
    });
    member.unmount();

    // A node has tasks of its own, about anything on it.
    getEntityTasks.mockReset().mockResolvedValue(nodeTasks);
    getEntityDetails.mockResolvedValue(onlineNode);
    const node = renderContent();
    expect(
      await screen.findByText("bridge 'vmbr0' does not exist"),
    ).toBeInTheDocument();
    expect(screen.getByText('CT 201')).toBeInTheDocument();
    expect(getEntityTasks).toHaveBeenCalledWith('component:default/shop', {
      errorsOnly: false,
    });
    node.unmount();

    getEntityTasks.mockClear();
    for (const details of [cluster, shopGroup]) {
      getEntityDetails.mockResolvedValue(details);
      const view = renderContent();
      expect(await screen.findByText('Connection')).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Tasks' }),
      ).not.toBeInTheDocument();
      view.unmount();
    }
    expect(getEntityTasks).not.toHaveBeenCalled();
  });

  it('shows the health of an instance, and of nothing else', async () => {
    getEntityDetails.mockResolvedValue(cluster);
    const healthy = renderContent();
    expect(await screen.findByText('healthy')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Health' })).toBeInTheDocument();
    expect(valueOf('Health', 'Quorum')).toHaveTextContent('quorate');
    expect(valueOf('Health', 'Updates')).toHaveTextContent('pve1: 12 pending');
    expect(getEntityHealth).toHaveBeenCalledWith('component:default/shop');
    healthy.unmount();

    getEntityHealth.mockResolvedValue(troubledCluster);
    const troubled = renderContent();
    expect(await screen.findByText('critical')).toBeInTheDocument();
    expect(valueOf('Health', 'High availability')).toHaveTextContent(
      'vm:100 on pve2: error',
    );
    expect(valueOf('Health', 'Ceph')).toHaveTextContent(
      'OSD_DOWN: 1 osds down',
    );
    troubled.unmount();

    // A failure stays in its card.
    getEntityHealth.mockRejectedValue(new Error('gateway timeout'));
    const failed = renderContent();
    expect(
      await screen.findByText('The health could not be read: gateway timeout'),
    ).toBeInTheDocument();
    expect(valueOf('Instance', 'Connection')).toHaveTextContent('Homelab');
    expect(screen.getByRole('heading', { name: 'Nodes' })).toBeInTheDocument();
    failed.unmount();

    getEntityHealth.mockClear();
    for (const details of [runningVm, onlineNode, shopGroup]) {
      getEntityDetails.mockResolvedValue(details);
      const view = renderContent();
      expect(await screen.findByText('Connection')).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: 'Health' }),
      ).not.toBeInTheDocument();
      view.unmount();
    }
    expect(getEntityHealth).not.toHaveBeenCalled();
  });

  it('leaves out what the user may not read, without asking the backend for it', async () => {
    // With every permission: one question for all parts of the view.
    getEntityDetails.mockResolvedValue(runningVm);
    const everything = renderContent(undefined, []);
    expect(
      await screen.findByRole('heading', { name: 'Tasks' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Guest system' }),
    ).toBeInTheDocument();
    expect(getAccess).toHaveBeenCalledTimes(1);
    expect(getEntityUsageHistory).toHaveBeenCalled();
    everything.unmount();

    // Without the permissions for what is shown next to the details.
    jest.clearAllMocks();
    const guest = renderContent(undefined, [
      'proxmox.usage.read',
      'proxmox.guest.info.read',
      'proxmox.guest.protection.read',
      'proxmox.task.read',
    ]);
    expect(await screen.findByText('Connection')).toBeInTheDocument();
    // The graphs show what the details say, from now on.
    expect(screen.getByRole('heading', { name: 'CPU' })).toBeInTheDocument();
    for (const name of ['Guest system', 'Snapshots', 'Backups', 'Tasks']) {
      expect(screen.queryByRole('heading', { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByText(/could not be/)).not.toBeInTheDocument();
    expect(getEntityDetails).toHaveBeenCalled();
    for (const read of [
      getEntityUsageHistory,
      getEntityGuestInfo,
      getEntityGuestProtection,
      getEntityTasks,
    ]) {
      expect(read).not.toHaveBeenCalled();
    }
    guest.unmount();

    // Without the health of an instance.
    jest.clearAllMocks();
    getEntityDetails.mockResolvedValue(cluster);
    const instance = renderContent(undefined, ['proxmox.health.read']);
    expect(await screen.findByText('Connection')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Health' }),
    ).not.toBeInTheDocument();
    expect(getEntityHealth).not.toHaveBeenCalled();
    instance.unmount();

    // Without the permission for the resource of an entity: nothing is
    // asked for, and there is nothing to retry.
    jest.clearAllMocks();
    renderContent(undefined, ['proxmox.entity.read']);
    expect(
      await screen.findByText('You are not allowed to view this in Proxmox'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'It requires the "proxmox.entity.read" permission. Ask an administrator of this portal for access.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(getEntityDetails).not.toHaveBeenCalled();
    expect(getEntityUsageHistory).not.toHaveBeenCalled();
  });
});
