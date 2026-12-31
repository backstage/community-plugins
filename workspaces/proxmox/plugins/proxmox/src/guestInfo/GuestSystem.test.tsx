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
import { screen, within } from '@testing-library/react';
import {
  runningVm,
  stoppedContainer,
  templateVm,
} from '../__fixtures__/details';
import {
  agentDisabledInfo,
  containerGuestInfo,
  vmGuestInfo,
} from '../__fixtures__/guestInfo';
import { GuestSystem } from './GuestSystem';
import { reachableAddresses } from './useGuestInfo';

const fetchInfo = jest.fn();

const card = () =>
  screen
    .getByRole('heading', { name: 'Guest system' })
    .closest('.bui-Card') as HTMLElement;

/** The cells of the interface table, row by row. */
const rows = () =>
  within(card())
    .getAllByRole('row')
    .slice(1)
    .map(row =>
      Array.from(row.querySelectorAll('td')).map(cell => {
        // An address a line.
        const lines = cell.querySelectorAll('.bui-Flex > .bui-Text');
        return lines.length
          ? Array.from(lines, line => line.textContent)
          : cell.textContent;
      }),
    );

describe('GuestSystem', () => {
  beforeEach(() => {
    fetchInfo.mockReset();
  });

  it('shows what the agent of a virtual machine and what a container reports', async () => {
    fetchInfo.mockResolvedValue(vmGuestInfo);
    const vm = await renderInTestApp(
      <GuestSystem details={runningVm} fetchInfo={fetchInfo} />,
    );

    expect(await screen.findByText('web-01.example.com')).toBeInTheDocument();
    expect(within(card()).getByText('Hostname')).toBeInTheDocument();
    expect(
      within(card()).getByText('Debian GNU/Linux 12 (bookworm)'),
    ).toBeInTheDocument();
    expect(within(card()).getByText('6.1.0-18-amd64')).toBeInTheDocument();
    expect(rows()).toEqual([
      [
        'eth0',
        ['10.0.0.5/24', '2001:db8::5/64', 'fe80::be24:11ff:fe44:bff0/64'],
        'bc:24:11:44:bf:f0',
      ],
      ['eth1', '—', 'bc:24:11:00:00:01'],
      ['docker0', ['172.17.0.1/16', '169.254.10.1/16'], '—'],
    ]);
    expect(fetchInfo).toHaveBeenCalledTimes(1);
    vm.unmount();

    // A container has interfaces, and no hostname or system to name.
    fetchInfo.mockResolvedValue(containerGuestInfo);
    await renderInTestApp(
      <GuestSystem
        details={{ ...stoppedContainer, status: 'running' }}
        fetchInfo={fetchInfo}
      />,
    );
    expect(await screen.findByText('10.0.0.7/24')).toBeInTheDocument();
    expect(within(card()).queryByText('Hostname')).not.toBeInTheDocument();
    expect(
      within(card()).queryByText('Operating system'),
    ).not.toBeInTheDocument();
  });

  it('says why there is nothing to show', async () => {
    // The reason the backend gives.
    fetchInfo.mockResolvedValue(agentDisabledInfo);
    const disabled = await renderInTestApp(
      <GuestSystem details={runningVm} fetchInfo={fetchInfo} />,
    );
    expect(
      await screen.findByText(
        /The QEMU guest agent is not enabled for web-01 \(100\)\. Enable it/,
      ),
    ).toBeInTheDocument();
    expect(within(card()).queryByRole('table')).not.toBeInTheDocument();
    disabled.unmount();

    // A guest that is not running is not asked at all.
    fetchInfo.mockClear();
    const stopped = await renderInTestApp(
      <GuestSystem details={stoppedContainer} fetchInfo={fetchInfo} />,
    );
    expect(
      screen.getByText(
        'cache-01 (201) is not running, so its addresses are not known.',
      ),
    ).toBeInTheDocument();
    stopped.unmount();
    const template = await renderInTestApp(
      <GuestSystem details={templateVm} fetchInfo={fetchInfo} />,
    );
    expect(
      screen.getByText(/is a template; there is no guest system to ask\./),
    ).toBeInTheDocument();
    expect(fetchInfo).not.toHaveBeenCalled();
    template.unmount();

    // A request that fails is explained in the card, and only there.
    fetchInfo.mockRejectedValue(new Error('Proxmox could not be reached'));
    await renderInTestApp(
      <GuestSystem details={runningVm} fetchInfo={fetchInfo} />,
    );
    expect(
      await screen.findByText(
        'The guest system could not be read: Proxmox could not be reached',
      ),
    ).toBeInTheDocument();
  });

  it('picks the addresses a guest can be reached at', () => {
    // Without prefix, without link-local addresses, IPv4 before IPv6.
    expect(reachableAddresses(vmGuestInfo)).toEqual([
      '10.0.0.5',
      '172.17.0.1',
      '2001:db8::5',
    ]);
    expect(reachableAddresses(agentDisabledInfo)).toEqual([]);
    expect(reachableAddresses(undefined)).toEqual([]);
  });
});
