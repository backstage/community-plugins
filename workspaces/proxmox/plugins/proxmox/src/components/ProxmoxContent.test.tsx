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
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  annotatedEntity,
  cluster,
  offlineNode,
  onlineNode,
  runningVm,
  stoppedContainer,
  templateVm,
} from '../__fixtures__/details';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { ProxmoxContent } from './ProxmoxContent';

const getEntityDetails = jest.fn();

function renderContent() {
  return renderInTestApp(
    <EntityProvider entity={annotatedEntity}>
      <ProxmoxContent />
    </EntityProvider>,
    { apis: [[proxmoxApiRef, { getEntityDetails }]] },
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
  beforeEach(() => getEntityDetails.mockReset());

  it('shows everything about a virtual machine', async () => {
    getEntityDetails.mockResolvedValue(runningVm);
    renderContent();

    expect(
      await screen.findByRole('heading', {
        name: 'Virtual machine web-01 (100)',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Open in Proxmox/ }),
    ).toHaveAttribute('href', runningVm.webUrl);

    expect(valueOf('Status', 'Status')).toHaveTextContent('running');
    expect(valueOf('Status', 'Node')).toHaveTextContent('pve1');
    expect(valueOf('Status', 'CPU')).toHaveTextContent('12.5 % of 4 CPUs');
    expect(valueOf('Status', 'Memory')).toHaveTextContent(
      '1 GiB of 4 GiB (25 %)',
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
    const { unmount } = renderContent();

    expect(
      await screen.findByRole('heading', { name: 'Container cache-01 (201)' }),
    ).toBeInTheDocument();
    expect(valueOf('Status', 'Status')).toHaveTextContent('stopped');
    expect(valueOf('Status', 'CPU')).toHaveTextContent(/^1 CPU$/);
    expect(valueOf('Status', 'Memory')).toHaveTextContent(/^512 MiB$/);
    expect(valueOf('Status', 'Swap')).toHaveTextContent('0 B of 256 MiB (0 %)');
    expect(valueOf('Status', 'Disk')).toHaveTextContent('0 B of 4 GiB (0 %)');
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
      '16 GiB of 64 GiB (25 %)',
    );
    expect(valueOf('Status', 'Swap')).toHaveTextContent('0 B of 8 GiB (0 %)');
    expect(valueOf('Status', 'Root filesystem')).toHaveTextContent(
      '10 GiB of 100 GiB (10 %)',
    );
    expect(valueOf('Status', 'Load average')).toHaveTextContent(
      '0.50, 0.25, 0.10',
    );
    expect(valueOf('Status', 'Uptime')).toHaveTextContent('1d 0h 0m');

    expect(rowsOf('Guests (2 virtual machines, 1 container)')).toEqual([
      ['100', 'web-01', 'Virtual machine', 'running', 'web, prod'],
      ['900', 'debian-12template', 'Virtual machine', 'stopped', '—'],
      ['201', 'cache-01', 'Container', 'stopped', 'cache'],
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
      ['201', 'cache-01', 'Container', 'stopped', 'cache'],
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
      [
        'pve1',
        'online',
        '50 % of 16 CPUs',
        '16 GiB of 64 GiB (25 %)',
        '1d 0h 0m',
      ],
      ['pve2', 'online', '25 % of 8 CPUs', '8 GiB of 32 GiB (25 %)', '1h 0m'],
      ['pve3', 'offline', 'unavailable', 'unavailable', 'unavailable'],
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
});
