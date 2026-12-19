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

import {
  createInventory,
  HOMELAB,
  SECRET,
  shopProxmox,
} from './__testUtils__/inventory';
import { parsePowerAction } from './ProxmoxPowerService';

const TASK = 'UPID:pve1:0000A1B2:00C0FFEE:67000000:qmstart:101:root@pam:';
const taskStatus = (node: string, task = TASK) =>
  `/nodes/${node}/tasks/${encodeURIComponent(task)}/status`;

function setup() {
  const proxmox = shopProxmox();
  const { power } = createInventory({
    connections: [HOMELAB],
    proxmox: { Homelab: proxmox },
  });
  const calls = () => proxmox.requests.map(r => `${r.method} ${r.path}`);
  return { proxmox, power, calls };
}

describe('ProxmoxPowerService', () => {
  it('accepts the four power actions and nothing else', () => {
    expect(
      ['start', 'shutdown', 'reboot', 'stop'].map(parsePowerAction),
    ).toEqual(['start', 'shutdown', 'reboot', 'stop']);
    for (const value of ['suspend', 'START', '', undefined, 1, ['start']]) {
      expect(() => parsePowerAction(value)).toThrow(
        expect.objectContaining({
          name: 'InputError',
          message: expect.stringContaining(
            'must be one of "start", "shutdown", "reboot", "stop"',
          ),
        }),
      );
    }
  });

  it('starts a virtual machine where it is and reports the finished task', async () => {
    const { proxmox, power, calls } = setup();
    let polls = 0;
    proxmox
      .on('POST', '/nodes/pve1/qemu/101/status/start', { data: TASK })
      .on('GET', taskStatus('pve1'), () => ({
        data:
          ++polls < 3
            ? { status: 'running' }
            : { status: 'stopped', exitstatus: 'OK' },
      }));

    await expect(power.setPower({ vmid: 101 }, 'start')).resolves.toEqual({
      action: 'start',
      type: 'vm',
      vmid: 101,
      name: 'web-01',
      node: 'pve1',
      taskId: TASK,
      finished: true,
    });
    expect(calls()).toEqual([
      'GET /cluster/resources',
      'POST /nodes/pve1/qemu/101/status/start',
      `GET ${taskStatus('pve1')}`,
      `GET ${taskStatus('pve1')}`,
      `GET ${taskStatus('pve1')}`,
    ]);
    // Nothing but the action is sent.
    expect(
      proxmox.requestsFor('POST', '/nodes/pve1/qemu/101/status/start')[0].body
        .size,
    ).toBe(0);
  });

  it('leaves a task that takes longer running, and copes with none', async () => {
    const { proxmox, power } = setup();
    proxmox
      .on('POST', '/nodes/pve1/lxc/201/status/shutdown', { data: TASK })
      .on('GET', taskStatus('pve1'), { data: { status: 'running' } })
      .on('POST', '/nodes/pve2/qemu/102/status/stop', { data: null });

    // A container, found by its id; ten seconds of polling, then an answer.
    await expect(
      power.setPower({ instance: 'Homelab', vmid: 201 }, 'shutdown'),
    ).resolves.toEqual({
      action: 'shutdown',
      type: 'container',
      vmid: 201,
      name: 'cache-01',
      node: 'pve1',
      taskId: TASK,
      finished: false,
    });
    expect(proxmox.requestsFor('GET', taskStatus('pve1'))).toHaveLength(21);

    await expect(power.setPower({ vmid: 102 }, 'stop')).resolves.toMatchObject({
      node: 'pve2',
      taskId: '',
      finished: true,
    });
  });

  it('fails with the reason when the task or the request fails', async () => {
    const { proxmox, power, calls } = setup();
    proxmox
      .on('POST', '/nodes/pve1/qemu/101/status/start', { data: TASK })
      .on('GET', taskStatus('pve1'), {
        data: { status: 'stopped', exitstatus: 'no bootable device' },
      })
      .on('POST', '/nodes/pve1/qemu/101/status/reboot', {
        status: 403,
        raw: `Permission check failed (/vms/101, VM.PowerMgmt) ${SECRET}`,
      });

    await expect(power.setPower({ vmid: 101 }, 'start')).rejects.toThrow(
      'Proxmox could not start web-01 (101) on connection "Homelab": no bootable device',
    );
    const denied = await power
      .setPower({ vmid: 101 }, 'reboot')
      .catch(error => error);
    expect(denied.name).toBe('NotAllowedError');
    expect(denied.message).toContain('VM.PowerMgmt');
    expect(denied.message).not.toContain(SECRET);

    // What cannot be powered is refused before anything is asked for.
    const before = calls().filter(call => call.startsWith('POST')).length;
    await expect(power.setPower({ vmid: 900 }, 'start')).rejects.toThrow(
      expect.objectContaining({
        name: 'InputError',
        message: '900 is a template; templates cannot be started or stopped',
      }),
    );
    await expect(power.setPower({ vmid: 999 }, 'start')).rejects.toThrow(
      expect.objectContaining({
        name: 'NotFoundError',
        message:
          'Proxmox connection "Homelab" has no virtual machine or container with the id 999',
      }),
    );
    await expect(
      power.setPower({ instance: 'Elsewhere', vmid: 101 }, 'start'),
    ).rejects.toThrow(expect.objectContaining({ name: 'NotFoundError' }));
    expect(calls().filter(call => call.startsWith('POST'))).toHaveLength(
      before,
    );
  });
});
