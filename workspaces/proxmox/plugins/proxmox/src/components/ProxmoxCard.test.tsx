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
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';
import { screen, within } from '@testing-library/react';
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
import { guestHistory, stoppedHistory } from '../__fixtures__/usage';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { ProxmoxCard } from './ProxmoxCard';

const getEntityDetails = jest.fn();
const getEntityUsageHistory = jest.fn();
const setEntityGuestPower = jest.fn();
const getEntityGuestInfo = jest.fn();
const getEntityGuestProtection = jest.fn();

function renderCard() {
  return renderInTestApp(
    <EntityProvider entity={annotatedEntity}>
      <ProxmoxCard />
    </EntityProvider>,
    {
      apis: [
        [
          proxmoxApiRef,
          {
            getEntityDetails,
            getEntityUsageHistory,
            setEntityGuestPower,
            getEntityGuestInfo,
            getEntityGuestProtection,
          },
        ],
      ],
    },
  );
}

/** The value shown next to a label of the card. */
function valueOf(label: string): HTMLElement {
  return screen.getByText(label).closest('div')!
    .nextElementSibling as HTMLElement;
}

async function backendError(status: number, name: string, message: string) {
  return ResponseError.fromResponse(
    // The shape of an error response of a Backstage backend.
    new Response(
      JSON.stringify({
        error: { name, message },
        request: { method: 'GET', url: '/entities/component/default/shop' },
        response: { statusCode: status },
      }),
      {
        status,
        headers: { 'content-type': 'application/json' },
      },
    ) as any,
  );
}

describe('ProxmoxCard', () => {
  beforeEach(() => {
    getEntityDetails.mockReset();
    getEntityUsageHistory.mockReset().mockResolvedValue(guestHistory);
    setEntityGuestPower.mockReset();
    getEntityGuestInfo.mockReset().mockResolvedValue(agentDisabledInfo);
    // Never answered, unless a test is about it.
    getEntityGuestProtection.mockReset().mockReturnValue(new Promise(() => {}));
  });

  it('summarizes a running virtual machine', async () => {
    getEntityDetails.mockResolvedValue(runningVm);
    renderCard();

    expect(
      await screen.findByRole('heading', {
        name: 'Virtual machine web-01 (100)',
      }),
    ).toBeInTheDocument();
    expect(getEntityDetails).toHaveBeenCalledWith('component:default/shop');

    expect(valueOf('Status')).toHaveTextContent('running');
    expect(valueOf('ID')).toHaveTextContent('100');
    expect(valueOf('Node')).toHaveTextContent('pve1');
    expect(valueOf('Connection')).toHaveTextContent('Homelab');
    expect(valueOf('CPU')).toHaveTextContent('12.5 % of 4 CPUs');
    expect(valueOf('Memory')).toHaveTextContent('25 % - 1 GiB of 4 GiB');
    expect(valueOf('Uptime')).toHaveTextContent('2d 3h 4m');
    expect(valueOf('Tags')).toHaveTextContent('web, prod');
    // A virtual machine has no swap and reports no disk usage.
    expect(screen.queryByText('Swap')).not.toBeInTheDocument();
    expect(screen.queryByText('Disk')).not.toBeInTheDocument();

    // Usage as bars, with the last hour next to them.
    expect(
      within(valueOf('CPU')).getByRole('meter', { name: 'CPU' }),
    ).toHaveAttribute('aria-valuenow', '13');
    expect(
      within(valueOf('Memory')).getByRole('meter', { name: 'Memory' }),
    ).toHaveAttribute('aria-valuenow', '25');
    expect(
      await screen.findByRole('img', { name: 'CPU usage over the last hour' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Memory usage over the last hour' }),
    ).toBeInTheDocument();
    expect(getEntityUsageHistory).toHaveBeenCalledTimes(1);
    expect(getEntityUsageHistory).toHaveBeenCalledWith(
      'component:default/shop',
    );

    expect(
      screen.getByRole('link', { name: /Open in Proxmox VE/ }),
    ).toHaveAttribute('href', 'https://pve.example.com:8006/#v1:0:=qemu%2F100');
    expect(screen.getByRole('link', { name: /Open console/ })).toHaveAttribute(
      'href',
      runningVm.consoleUrl,
    );
    expect(screen.getByRole('link', { name: 'View details' })).toHaveAttribute(
      'href',
      '/proxmox',
    );
  });

  it('summarizes a stopped container and a template by what is configured', async () => {
    getEntityDetails.mockResolvedValue(stoppedContainer);
    getEntityUsageHistory.mockResolvedValue(stoppedHistory);
    const { unmount } = renderCard();

    expect(
      await screen.findByRole('heading', { name: 'Container cache-01 (201)' }),
    ).toBeInTheDocument();
    expect(valueOf('Status')).toHaveTextContent('stopped');
    expect(valueOf('ID')).toHaveTextContent('201');
    expect(valueOf('Node')).toHaveTextContent('pve2');
    // Nothing is in use, so the card shows what the container may use.
    expect(valueOf('CPU')).toHaveTextContent(/^1 CPU$/);
    expect(valueOf('Memory')).toHaveTextContent(/^512 MiB$/);
    expect(valueOf('Swap')).toHaveTextContent(/^256 MiB$/);
    expect(valueOf('Disk')).toHaveTextContent(/^4 GiB$/);
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByText('Uptime')).not.toBeInTheDocument();
    expect(screen.queryByText('Tags')).not.toBeInTheDocument();
    unmount();

    getEntityDetails.mockResolvedValue(templateVm);
    renderCard();
    expect(
      await screen.findByRole('heading', {
        name: 'Virtual machine debian-12 (900)',
      }),
    ).toBeInTheDocument();
    expect(valueOf('Status')).toHaveTextContent('stopped');
    expect(valueOf('Status')).toHaveTextContent('template');
  });

  it('summarizes a node, online or offline', async () => {
    getEntityDetails.mockResolvedValue(onlineNode);
    const { unmount } = renderCard();

    expect(
      await screen.findByRole('heading', { name: 'Node pve1' }),
    ).toBeInTheDocument();
    expect(valueOf('Status')).toHaveTextContent('online');
    expect(valueOf('CPU')).toHaveTextContent('50 % of 16 CPUs');
    expect(valueOf('Memory')).toHaveTextContent('25 % - 16 GiB of 64 GiB');
    expect(valueOf('Swap')).toHaveTextContent('0 % - 0 B of 8 GiB');
    expect(
      within(valueOf('Root filesystem')).getByRole('meter', {
        name: 'Root filesystem',
      }),
    ).toHaveAttribute('aria-valuetext', '10 % - 10 GiB of 100 GiB');
    expect(valueOf('Load average')).toHaveTextContent('0.50, 0.25, 0.10');
    expect(valueOf('Uptime')).toHaveTextContent('1d 0h 0m');
    expect(valueOf('Guests')).toHaveTextContent(
      '2 virtual machines, 1 container',
    );
    unmount();

    getEntityDetails.mockResolvedValue(offlineNode);
    renderCard();
    expect(
      await screen.findByRole('heading', { name: 'Node pve2' }),
    ).toBeInTheDocument();
    expect(valueOf('Status')).toHaveTextContent('offline');
    // Not zero: the figures of an offline node are not known.
    expect(valueOf('CPU')).toHaveTextContent('unavailable');
    expect(valueOf('Memory')).toHaveTextContent('unavailable');
    expect(valueOf('Swap')).toHaveTextContent('unavailable');
    expect(valueOf('Root filesystem')).toHaveTextContent('unavailable');
    expect(valueOf('Load average')).toHaveTextContent('unavailable');
    expect(valueOf('Uptime')).toHaveTextContent('unavailable');
    expect(valueOf('Guests')).toHaveTextContent(
      '0 virtual machines, 1 container',
    );
  });

  it('summarizes an instance', async () => {
    getEntityDetails.mockResolvedValue(cluster);
    renderCard();

    expect(
      await screen.findByRole('heading', {
        name: 'Proxmox VE instance Homelab',
      }),
    ).toBeInTheDocument();
    expect(valueOf('Connection')).toHaveTextContent('Homelab');
    expect(valueOf('Proxmox VE version')).toHaveTextContent('8.4.1');
    expect(valueOf('Cluster')).toHaveTextContent('lab');
    expect(valueOf('Nodes')).toHaveTextContent('3 nodes, 2 online');
    expect(valueOf('Guests')).toHaveTextContent(
      '5 virtual machines, 1 container',
    );
    expect(
      screen.getByRole('link', { name: /Open in Proxmox VE/ }),
    ).toHaveAttribute('href', 'https://pve.example.com:8006');
  });

  it('shows a placeholder first and keeps the values while refreshing', async () => {
    let resolveFirst!: (details: ProxmoxEntityDetails) => void;
    let resolveSecond!: (details: ProxmoxEntityDetails) => void;
    getEntityDetails
      .mockReturnValueOnce(new Promise(resolve => (resolveFirst = resolve)))
      .mockReturnValueOnce(new Promise(resolve => (resolveSecond = resolve)));
    renderCard();

    expect(
      await screen.findByRole('progressbar', {
        name: 'Loading Proxmox details',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Proxmox' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Status')).not.toBeInTheDocument();

    resolveFirst(runningVm);
    expect(await screen.findByText('running')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Refresh Proxmox details' }),
    );
    expect(getEntityDetails).toHaveBeenCalledTimes(2);
    // Still there while the second request is on its way.
    expect(screen.getByText('running')).toBeInTheDocument();

    resolveSecond({ ...runningVm, status: 'paused' });
    expect(await screen.findByText('paused')).toBeInTheDocument();
    expect(screen.queryByText('running')).not.toBeInTheDocument();
  });

  it('explains a failure in place and retries on request', async () => {
    getEntityDetails
      .mockRejectedValueOnce(
        await backendError(
          404,
          'NotFoundError',
          'Proxmox connection "Homelab" has no virtual machine or container with the id 101',
        ),
      )
      .mockRejectedValueOnce(
        await backendError(
          400,
          'InputError',
          'Several Proxmox connections are configured: "Homelab", "Office". Set the "proxmox.com/instance" annotation of the entity to the host or title of one of them.',
        ),
      )
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(runningVm);
    renderCard();

    expect(
      await screen.findByText('The Proxmox details could not be loaded'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Proxmox connection "Homelab" has no virtual machine or container with the id 101',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'View details' }),
    ).not.toBeInTheDocument();

    const retry = () =>
      userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await retry();
    expect(
      await screen.findByText(/"Homelab", "Office".*proxmox\.com\/instance/),
    ).toBeInTheDocument();

    // The backend does not answer at all.
    await retry();
    expect(await screen.findByText('Failed to fetch')).toBeInTheDocument();

    await retry();
    expect(await screen.findByText('running')).toBeInTheDocument();
    expect(
      screen.queryByText('The Proxmox details could not be loaded'),
    ).not.toBeInTheDocument();
  });

  it('summarizes a group of guests, also one with missing ids or no members', async () => {
    getEntityDetails.mockResolvedValue(shopGroup);
    const { unmount } = renderCard();

    expect(
      await screen.findByRole('heading', { name: 'Guests tagged shop' }),
    ).toBeInTheDocument();
    expect(valueOf('Connection')).toHaveTextContent('Homelab');
    expect(valueOf('Guests')).toHaveTextContent('3 guests, 2 running');
    expect(valueOf('CPU')).toHaveTextContent('37.5 % of 6 CPUs');
    expect(valueOf('Memory')).toHaveTextContent('30 % - 1.5 GiB of 5 GiB');
    expect(valueOf('Disk')).toHaveTextContent('25 % - 2 GiB of 8 GiB');
    expect(screen.getAllByRole('meter')).toHaveLength(3);
    expect(screen.queryByText(/not found/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View details' })).toHaveAttribute(
      'href',
      '/proxmox',
    );
    // A group has no sparklines, so the history of its members is not read.
    expect(getEntityUsageHistory).not.toHaveBeenCalled();
    unmount();

    getEntityDetails.mockResolvedValue(idGroup);
    const ids = renderCard();
    expect(
      await screen.findByRole('heading', { name: 'Guests 102, 998, 999' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Guests 998, 999 were not found'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Proxmox connection "Homelab" has no virtual machine or container with these ids.',
      ),
    ).toBeInTheDocument();
    expect(valueOf('Guests')).toHaveTextContent('1 guest, 0 running');
    expect(valueOf('CPU')).toHaveTextContent('2 CPUs');
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(screen.queryByText('Disk')).not.toBeInTheDocument();
    ids.unmount();

    getEntityDetails.mockResolvedValue(emptyGroup);
    renderCard();
    expect(
      await screen.findByRole('heading', {
        name: 'Guests tagged shop or db in pool pool-prod',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'No virtual machine or container is tagged shop or db in pool pool-prod on Homelab.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Connection')).not.toBeInTheDocument();
    expect(screen.queryByText(/not found/)).not.toBeInTheDocument();
  });

  it('changes the power state of its guest from the menu', async () => {
    getEntityDetails
      .mockResolvedValueOnce(runningVm)
      .mockResolvedValue({ ...runningVm, status: 'stopped' });
    setEntityGuestPower.mockResolvedValue({
      action: 'shutdown',
      type: 'vm',
      vmid: 100,
      node: 'pve1',
      taskId: '',
      finished: true,
    });
    renderCard();

    await userEvent.click(await screen.findByRole('button', { name: 'Power' }));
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
    expect(setEntityGuestPower).toHaveBeenCalledWith(
      'component:default/shop',
      'shutdown',
    );
    // The details were read again and show the new status.
    expect(await screen.findByText('stopped')).toBeInTheDocument();
    expect(getEntityDetails).toHaveBeenCalledTimes(2);
  });

  it('links to the shell of a node, and to no console of what is not running', async () => {
    getEntityDetails.mockResolvedValue(onlineNode);
    const node = renderCard();
    const shell = await screen.findByRole('link', { name: /Open shell/ });
    expect(shell).toHaveAttribute('href', onlineNode.consoleUrl);
    // A new tab that cannot reach back into Backstage.
    expect(shell).toHaveAttribute('target', '_blank');
    expect(shell).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByRole('link', { name: /Open console/ })).toBeNull();
    node.unmount();

    for (const details of [
      stoppedContainer,
      templateVm,
      offlineNode,
      cluster,
    ]) {
      getEntityDetails.mockResolvedValue(details);
      const view = renderCard();
      expect(
        await screen.findByRole('link', { name: /Open in Proxmox VE/ }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: /Open (console|shell)/ }),
      ).toBeNull();
      view.unmount();
    }
  });

  it('lists the addresses of a running guest, and asks no other', async () => {
    getEntityDetails.mockResolvedValue(runningVm);
    getEntityGuestInfo.mockResolvedValue(vmGuestInfo);
    const running = renderCard();
    // Without the link-local ones, and without prefix.
    expect(await screen.findByText('IP addresses')).toBeInTheDocument();
    expect(valueOf('IP addresses')).toHaveTextContent(
      /^10\.0\.0\.5, 172\.17\.0\.1, 2001:db8::5$/,
    );
    expect(getEntityGuestInfo).toHaveBeenCalledTimes(1);
    expect(getEntityGuestInfo).toHaveBeenCalledWith('component:default/shop');
    running.unmount();

    // Nothing known, or nothing readable: the card is as it was.
    for (const answer of [
      () => getEntityGuestInfo.mockResolvedValue(agentDisabledInfo),
      () => getEntityGuestInfo.mockRejectedValue(new Error('no answer')),
    ]) {
      answer();
      const view = renderCard();
      expect(await screen.findByText('Uptime')).toBeInTheDocument();
      expect(valueOf('Status')).toHaveTextContent('running');
      expect(screen.queryByText('IP addresses')).not.toBeInTheDocument();
      expect(screen.queryByText(/no answer/)).not.toBeInTheDocument();
      view.unmount();
    }

    getEntityGuestInfo.mockClear();
    for (const details of [stoppedContainer, templateVm, onlineNode, cluster]) {
      getEntityDetails.mockResolvedValue(details);
      const view = renderCard();
      expect(await screen.findByText('Connection')).toBeInTheDocument();
      expect(screen.queryByText('IP addresses')).not.toBeInTheDocument();
      view.unmount();
    }
    expect(getEntityGuestInfo).not.toHaveBeenCalled();
  });

  it('shows the last backup of a guest and warns when no backup job covers it', async () => {
    getEntityDetails.mockResolvedValue(runningVm);
    getEntityGuestProtection.mockResolvedValue({
      ...protectedGuest,
      backups: [
        {
          ...protectedGuest.backups[0],
          time: Math.floor(Date.now() / 1000) - 5 * 3600,
        },
        protectedGuest.backups[1],
      ],
    });
    const covered = renderCard();
    expect(await screen.findByText('Last backup')).toBeInTheDocument();
    expect(valueOf('Last backup')).toHaveTextContent(/^5 hours ago \(.+\)$/);
    expect(screen.queryByText(/No backup job/)).not.toBeInTheDocument();
    expect(getEntityGuestProtection).toHaveBeenCalledTimes(1);
    expect(getEntityGuestProtection).toHaveBeenCalledWith(
      'component:default/shop',
    );
    covered.unmount();

    // A stopped guest is asked just the same.
    getEntityDetails.mockResolvedValue(stoppedContainer);
    getEntityGuestProtection.mockResolvedValue(unprotectedGuest);
    const never = renderCard();
    expect(await screen.findByText('Last backup')).toBeInTheDocument();
    expect(valueOf('Last backup')).toHaveTextContent(
      'noneNo backup job covers this container.',
    );
    never.unmount();

    // Not readable: the card is as it was.
    getEntityGuestProtection.mockRejectedValue(new Error('no answer'));
    const failed = renderCard();
    expect(await screen.findByText('Connection')).toBeInTheDocument();
    expect(screen.queryByText('Last backup')).not.toBeInTheDocument();
    expect(screen.queryByText(/no answer/)).not.toBeInTheDocument();
    failed.unmount();

    getEntityGuestProtection.mockClear();
    for (const details of [onlineNode, cluster]) {
      getEntityDetails.mockResolvedValue(details);
      const view = renderCard();
      expect(await screen.findByText('Connection')).toBeInTheDocument();
      expect(screen.queryByText('Last backup')).not.toBeInTheDocument();
      view.unmount();
    }
    expect(getEntityGuestProtection).not.toHaveBeenCalled();
  });
});
