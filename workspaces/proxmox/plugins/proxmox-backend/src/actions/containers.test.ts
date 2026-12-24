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
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { completedTask, setupActions } from '../__testUtils__/actionHarness';

const POWER_TASK = 'UPID:pve:0003:qmstart:101:root@pam:';

function powerFake(kind: 'qemu' | 'lxc', vmid: number, initial: string) {
  let status = initial;
  const base = `/nodes/pve/${kind}/${vmid}`;
  const proxmox = FakeProxmox.create()
    .on('GET', `${base}/status/current`, () => ({ data: { status } }))
    .on('POST', `${base}/status/start`, () => {
      status = 'running';
      return { data: POWER_TASK };
    })
    .on('POST', `${base}/status/stop`, () => {
      status = 'stopped';
      return { data: POWER_TASK };
    });
  return completedTask(proxmox, 'pve', POWER_TASK);
}

const STOP_TASK = 'UPID:pve:0004:qmstop:101:root@pam:';
const DELETE_TASK = 'UPID:pve:0005:qmdestroy:101:root@pam:';

function deleteFake(kind: 'qemu' | 'lxc', vmid: number, status: string) {
  const base = `/nodes/pve/${kind}/${vmid}`;
  const proxmox = FakeProxmox.create()
    .on('GET', `${base}/status/current`, { data: { status } })
    .on('POST', `${base}/status/stop`, { data: STOP_TASK })
    .on('DELETE', base, { data: DELETE_TASK });
  completedTask(proxmox, 'pve', STOP_TASK);
  return completedTask(proxmox, 'pve', DELETE_TASK);
}

describe('proxmox:get-container', () => {
  it('reads a container and reports its hostname', async () => {
    const proxmox = FakeProxmox.create()
      .on('GET', '/nodes/pve/lxc/201/status/current', {
        data: { status: 'stopped' },
      })
      .on('GET', '/nodes/pve/lxc/201/config', {
        data: { hostname: 'cache-01', memory: 512 },
      });
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('get-container', {
      node: 'pve',
      vmid: 201,
    });

    expect(output).toMatchObject({
      vmid: 201,
      hostname: 'cache-01',
      status: 'stopped',
    });
    expect(output).not.toHaveProperty('name');
  });

  it('reports a VMID that belongs to a VM as not found', async () => {
    const proxmox = FakeProxmox.create().on(
      'GET',
      '/nodes/pve/lxc/101/status/current',
      {
        status: 500,
        errors: {
          detail: "Configuration file 'nodes/pve/lxc/101.conf' does not exist",
        },
      },
    );
    const { invoke } = setupActions({ proxmox });

    const error: Error = await invoke('get-container', {
      node: 'pve',
      vmid: 101,
    }).then(
      () => {
        throw new Error('expected the action to fail');
      },
      (e: Error) => e,
    );

    expect(error.name).toBe('NotFoundError');
  });
});

describe('proxmox:create-container', () => {
  const TASK = 'UPID:pve:0006:vzcreate:203:root@pam:';

  it('creates a container and allocates a VMID', async () => {
    const proxmox = FakeProxmox.create()
      .on('GET', '/cluster/nextid', { data: '203' })
      .on('POST', '/nodes/pve/lxc', { data: TASK });
    completedTask(proxmox, 'pve', TASK);
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('create-container', {
      node: 'pve',
      hostname: 'cache-02',
      ostemplate: 'local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst',
      storage: 'local',
      rootfsSize: 4,
    });

    expect(output).toMatchObject({
      connectionTitle: 'Dev Proxmox',
      // What the proxmox.com/instance annotation of a component takes.
      instance: 'localhost:8006',
      vmid: 203,
      hostname: 'cache-02',
      exitStatus: 'OK',
    });
    const body = proxmox.requestsFor('POST', '/nodes/pve/lxc')[0].body;
    expect(body.get('rootfs')).toBe('local:4');
    expect(body.get('ostemplate')).toBe(
      'local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst',
    );
  });

  it('surfaces a missing OS template', async () => {
    const proxmox = FakeProxmox.create()
      .on('GET', '/cluster/nextid', { data: '203' })
      .on('POST', '/nodes/pve/lxc', {
        status: 500,
        errors: {
          ostemplate: "volume 'local:vztmpl/nope.tar.zst' does not exist",
        },
      });
    const { invoke } = setupActions({ proxmox });

    await expect(
      invoke('create-container', {
        node: 'pve',
        hostname: 'cache-02',
        ostemplate: 'local:vztmpl/nope.tar.zst',
      }),
    ).rejects.toThrow(/nope.tar.zst' does not exist/);
  });
});

describe('proxmox:set-container-power-state', () => {
  it('starts a stopped container', async () => {
    const proxmox = powerFake('lxc', 201, 'stopped');
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('set-container-power-state', {
      node: 'pve',
      vmid: 201,
      state: 'start',
    });

    expect(output).toMatchObject({ status: 'running', changed: true });
  });

  it('offers only the states Proxmox supports for containers', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();
    const states = (
      actions.find(a => a.name === 'set-container-power-state')!.schema
        .input as any
    ).properties.state.enum;

    expect(states).toEqual(['start', 'stop', 'shutdown', 'reboot']);
  });

  it('rejects suspend without calling Proxmox', async () => {
    const proxmox = powerFake('lxc', 201, 'running');
    const { invoke } = setupActions({ proxmox });

    await expect(
      invoke('set-container-power-state', {
        node: 'pve',
        vmid: 201,
        state: 'suspend',
      }),
    ).rejects.toThrow(/Invalid input/);
    expect(proxmox.requests).toHaveLength(0);
  });
});

describe('proxmox:update-container-config', () => {
  function fake() {
    return FakeProxmox.create()
      .on('PUT', '/nodes/pve/lxc/201/config', { data: null })
      .on('GET', '/nodes/pve/lxc/201/config', {
        data: { hostname: 'cache-01', cores: 2, memory: 2048, swap: 512 },
      });
  }

  it('sends only the fields that were given, and reports the configuration', async () => {
    const proxmox = fake();
    const { invoke } = setupActions({ proxmox });
    const sent = () =>
      proxmox
        .requestsFor('PUT', '/nodes/pve/lxc/201/config')
        .map(request => Object.fromEntries(request.body.entries()));

    const { output } = await invoke('update-container-config', {
      node: 'pve',
      vmid: 201,
      memory: 2048,
    });
    expect(sent()).toEqual([{ memory: '2048' }]);
    expect(output).toEqual({
      connectionTitle: expect.any(String),
      instance: expect.stringMatching(/:\d+$/),
      node: 'pve',
      vmid: 201,
      config: { hostname: 'cache-01', cores: 2, memory: 2048, swap: 512 },
    });

    // Everything it can change; a hostname left empty by a form is not sent.
    await invoke('update-container-config', {
      node: 'pve',
      vmid: 201,
      hostname: '',
      cores: 4,
      memory: 4096,
      swap: 0,
      tags: 'web;dev',
      description: 'Cache of the shop',
    });
    expect(sent()[1]).toEqual({
      cores: '4',
      memory: '4096',
      swap: '0',
      tags: 'web;dev',
      description: 'Cache of the shop',
    });
  });

  it('refuses a call that changes nothing, and reports a missing container', async () => {
    const proxmox = fake();
    const { invoke } = setupActions({ proxmox });

    await expect(
      invoke('update-container-config', { node: 'pve', vmid: 201 }),
    ).rejects.toThrow(/at least one/i);
    await expect(
      invoke('update-container-config', {
        node: 'pve',
        vmid: 201,
        hostname: '',
      }),
    ).rejects.toThrow(/at least one/i);
    expect(proxmox.requests).toHaveLength(0);

    const missing = FakeProxmox.create().on(
      'PUT',
      '/nodes/pve/lxc/999/config',
      {
        status: 500,
        raw: JSON.stringify({
          data: null,
          message: "Configuration file 'nodes/pve/lxc/999.conf' does not exist",
        }),
      },
    );
    await expect(
      setupActions({ proxmox: missing }).invoke('update-container-config', {
        node: 'pve',
        vmid: 999,
        cores: 2,
      }),
    ).rejects.toThrow(/does not exist|not found/i);
  });
});

describe('proxmox:delete-container', () => {
  it('deletes a stopped container', async () => {
    const proxmox = deleteFake('lxc', 201, 'stopped');
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('delete-container', {
      node: 'pve',
      vmid: 201,
    });

    expect(output).toMatchObject({
      vmid: 201,
      taskId: DELETE_TASK,
      exitStatus: 'OK',
    });
    expect(
      proxmox.requestsFor('POST', '/nodes/pve/lxc/201/status/stop'),
    ).toHaveLength(0);
  });

  it('refuses to delete a running container', async () => {
    const proxmox = deleteFake('lxc', 201, 'running');
    const { invoke } = setupActions({ proxmox });

    await expect(
      invoke('delete-container', { node: 'pve', vmid: 201 }),
    ).rejects.toThrow(
      /container 201 on node pve is running; set stopIfRunning/,
    );
    expect(proxmox.requestsFor('DELETE', '/nodes/pve/lxc/201')).toHaveLength(0);
  });

  it('stops a running container first when asked to', async () => {
    const proxmox = deleteFake('lxc', 201, 'running');
    const { invoke } = setupActions({ proxmox });

    await invoke('delete-container', {
      node: 'pve',
      vmid: 201,
      stopIfRunning: true,
    });

    expect(
      proxmox.requestsFor('POST', '/nodes/pve/lxc/201/status/stop'),
    ).toHaveLength(1);
    expect(proxmox.requestsFor('DELETE', '/nodes/pve/lxc/201')).toHaveLength(1);
  });

  it('deletes only the container with the expected name, when one is given', async () => {
    const named = (status: string) =>
      completedTask(
        completedTask(
          FakeProxmox.create()
            .on('GET', '/nodes/pve/lxc/201/status/current', {
              data: { status, name: 'cache-01' },
            })
            .on('POST', '/nodes/pve/lxc/201/status/stop', { data: STOP_TASK })
            .on('DELETE', '/nodes/pve/lxc/201', { data: DELETE_TASK }),
          'pve',
          STOP_TASK,
        ),
        'pve',
        DELETE_TASK,
      );

    // Another guest has that VMID: neither stopped nor deleted.
    const other = named('running');
    await expect(
      setupActions({ proxmox: other }).invoke('delete-container', {
        node: 'pve',
        vmid: 201,
        expectedName: 'proxy-01',
        stopIfRunning: true,
      }),
    ).rejects.toThrow(
      /container 201 on node pve is named "cache-01", not "proxy-01"; it was not deleted/,
    );
    expect(other.requests.filter(request => request.method !== 'GET')).toEqual(
      [],
    );

    const same = named('stopped');
    const { output } = await setupActions({ proxmox: same }).invoke(
      'delete-container',
      { node: 'pve', vmid: 201, expectedName: 'cache-01' },
    );
    expect(output).toMatchObject({ vmid: 201, taskId: DELETE_TASK });
    expect(same.requestsFor('DELETE', '/nodes/pve/lxc/201')).toHaveLength(1);

    // A name left empty by a form checks nothing.
    const unchecked = named('stopped');
    await setupActions({ proxmox: unchecked }).invoke('delete-container', {
      node: 'pve',
      vmid: 201,
      expectedName: '',
    });
    expect(unchecked.requestsFor('DELETE', '/nodes/pve/lxc/201')).toHaveLength(
      1,
    );
  });
});
