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

import { mockApis, renderInTestApp } from '@backstage/frontend-test-utils';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import {
  ProxmoxEntityDetails,
  ProxmoxPowerAction,
  ProxmoxPowerResult,
} from '@backstage-community/plugin-proxmox-common';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import {
  onlineNode,
  runningVm,
  shopGroup,
  stoppedContainer,
  templateVm,
} from '../__fixtures__/details';
import { usePowerControl } from './usePowerControl';

const send = jest.fn();
const refresh = jest.fn();

function Harness(props: { details?: ProxmoxEntityDetails }) {
  const { menu, feedback } = usePowerControl(props.details, send, refresh);
  return (
    <>
      {menu}
      {feedback}
    </>
  );
}

function renderControl(
  details: ProxmoxEntityDetails | undefined,
  result:
    | AuthorizeResult.ALLOW
    | AuthorizeResult.DENY
    | ((request: {
        resourceRef?: string;
      }) =>
        | AuthorizeResult.ALLOW
        | AuthorizeResult.DENY) = AuthorizeResult.ALLOW,
) {
  return renderInTestApp(
    // The permission hook remembers answers; every test starts without any.
    <SWRConfig value={{ provider: () => new Map() }}>
      <Harness details={details} />
    </SWRConfig>,
    {
      apis: [[permissionApiRef, mockApis.permission({ authorize: result })]],
    },
  );
}

const result = (
  action: ProxmoxPowerAction,
  finished: boolean,
): ProxmoxPowerResult => ({
  action,
  type: 'vm',
  vmid: 100,
  node: 'pve1',
  taskId: 'UPID:pve1:1:2:3:qmstart:100:root@pam:',
  finished,
});

/** Opens the menu and returns its entries by name, with whether they can be chosen. */
async function openMenu() {
  await userEvent.click(await screen.findByRole('button', { name: 'Power' }));
  const menu = await screen.findByRole('menu');
  const items = within(menu).getAllByRole('menuitem');
  return {
    enabled: items
      .filter(item => item.getAttribute('aria-disabled') !== 'true')
      .map(item => item.textContent),
    all: items.map(item => item.textContent),
    choose: (name: string) =>
      userEvent.click(within(menu).getByRole('menuitem', { name })),
  };
}

describe('usePowerControl', () => {
  beforeEach(() => {
    send.mockReset();
    refresh.mockReset();
  });

  it('starts a stopped guest without asking, and says what became of it', async () => {
    send.mockResolvedValue(result('start', true));
    renderControl(stoppedContainer);

    const menu = await openMenu();
    expect(menu.all).toEqual(['Start', 'Shut down', 'Reboot', 'Stop']);
    expect(menu.enabled).toEqual(['Start']);
    await menu.choose('Start');

    expect(
      await screen.findByText('cache-01 (201) was started'),
    ).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('start');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // The view reads the details again to show the new status.
    expect(refresh).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/was started/)).not.toBeInTheDocument();
  });

  it('asks before interrupting a running guest, and sends nothing when cancelled', async () => {
    send.mockResolvedValue(result('stop', false));
    renderControl(runningVm);

    const menu = await openMenu();
    expect(menu.enabled).toEqual(['Shut down', 'Reboot', 'Stop']);
    await menu.choose('Reboot');

    let dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Reboot web-01 (100)?' }),
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      'web-01 (100) is shut down and started again.',
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();

    // Stopping is the drastic one, and says so.
    await (await openMenu()).choose('Stop');
    dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(
      'stopped immediately, without shutting down its operating system',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Stop' }));

    // The task was still running when the backend answered.
    expect(
      await screen.findByText('The stop of web-01 (100) was requested'),
    ).toBeInTheDocument();
    expect(send).toHaveBeenCalledWith('stop');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('explains a failure with the reason of the backend', async () => {
    send.mockRejectedValue(
      Object.assign(new Error('Request failed with 403'), {
        body: {
          error: {
            message:
              'The configured Proxmox credentials are not permitted to perform POST /nodes/pve1/qemu/100/status/shutdown',
          },
        },
      }),
    );
    renderControl(runningVm);

    await (await openMenu()).choose('Shut down');
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Shut down' }),
    );

    expect(
      await screen.findByText('web-01 (100) could not be shut down'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/credentials are not permitted to perform POST/),
    ).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('is absent without the permission, for templates and for anything that is no guest', async () => {
    const denied = await renderControl(runningVm, AuthorizeResult.DENY);
    // Let the permission be answered before looking for what must not come.
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(screen.queryByRole('button', { name: 'Power' })).toBeNull();
    denied.unmount();

    // What has no power state is not even asked about.
    const asked: Array<string | undefined> = [];
    const only = (ref: string) => (request: { resourceRef?: string }) => {
      asked.push(request.resourceRef);
      return request.resourceRef === ref
        ? AuthorizeResult.ALLOW
        : AuthorizeResult.DENY;
    };
    for (const details of [templateVm, onlineNode, shopGroup, undefined]) {
      const view = await renderControl(details, only('nothing'));
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(screen.queryByRole('button', { name: 'Power' })).toBeNull();
      view.unmount();
    }
    expect(asked).toEqual([]);

    // The permission is asked for the guest that is shown: a policy may
    // allow one guest and not another.
    const mine = `guest:${runningVm.instance}/${runningVm.vmid}`;
    const own = await renderControl(runningVm, only(mine));
    expect(
      await screen.findByRole('button', { name: 'Power' }),
    ).toBeInTheDocument();
    own.unmount();
    const other = await renderControl(stoppedContainer, only(mine));
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(screen.queryByRole('button', { name: 'Power' })).toBeNull();
    other.unmount();
    expect(asked).toEqual([
      mine,
      `guest:${stoppedContainer.instance}/${stoppedContainer.vmid}`,
    ]);
    expect(mine).toMatch(/^guest:[^/]+:8006\/\d+$/);
  });
});
