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
import { createInventory, HOMELAB } from './__testUtils__/inventory';
import { TASK_LIMIT, toTask } from './ProxmoxTasksService';

const START = 1_797_689_647;

const FAILED_START = {
  upid: 'UPID:pve1:000017AA:005DB4AF:6B26912F:qmstart:101:root@pam:',
  type: 'qmstart',
  id: '101',
  user: 'root@pam',
  node: 'pve1',
  starttime: START,
  endtime: START + 1,
  status: 'start failed: QEMU exited with code 1',
};
const CREATED = {
  upid: 'UPID:pve1:0000020F:0047C97E:6B265912:qmcreate:101:svc@pve!token:',
  type: 'qmcreate',
  id: '101',
  user: 'svc@pve!token',
  node: 'pve1',
  starttime: START - 3600,
  endtime: START - 3590,
  status: 'OK',
};
const RUNNING_BACKUP = {
  upid: 'UPID:pve1:00003BBC:006A267E:6B26B10B:vzdump:101:root@pam:',
  type: 'vzdump',
  id: 101,
  user: 'root@pam',
  starttime: START + 600,
};
const SHELL = {
  upid: 'UPID:pve1:00003BBD:006A267F:6B26B10C:vncshell::root@pam:',
  type: 'vncshell',
  id: '',
  user: 'root@pam',
  node: 'pve1',
  starttime: START + 60,
  endtime: START + 90,
  status: 'OK',
};

function setup(tasks: object[] = [CREATED, RUNNING_BACKUP, FAILED_START]) {
  const proxmox = FakeProxmox.create()
    .on('GET', '/cluster/resources', {
      data: [
        { type: 'node', node: 'pve1', status: 'online' },
        { type: 'qemu', vmid: 101, name: 'web-01', node: 'pve1' },
        { type: 'lxc', vmid: 201, name: 'cache-01', node: 'pve2' },
      ],
    })
    .on('GET', '/nodes/pve1/tasks', { data: tasks })
    .on('GET', '/nodes/pve2/tasks', { data: null });
  const { tasks: service } = createInventory({
    connections: [HOMELAB],
    proxmox: { Homelab: proxmox },
  });
  const query = (path: string) =>
    Object.fromEntries(proxmox.requestsFor('GET', path).at(-1)!.query);
  return { proxmox, service, query };
}

describe('ProxmoxTasksService', () => {
  it('lists the tasks of a guest newest first, with how each ended', async () => {
    const { proxmox, service, query } = setup();

    await expect(
      service.getTasks({ kind: 'guest', vmid: 101 }),
    ).resolves.toEqual({
      type: 'vm',
      vmid: 101,
      node: 'pve1',
      errorsOnly: false,
      tasks: [
        // Still running: no end, no result; the node is that of the list.
        {
          id: RUNNING_BACKUP.upid,
          type: 'vzdump',
          subject: '101',
          user: 'root@pam',
          node: 'pve1',
          startTime: START + 600,
          outcome: 'running',
        },
        {
          id: FAILED_START.upid,
          type: 'qmstart',
          subject: '101',
          user: 'root@pam',
          node: 'pve1',
          startTime: START,
          endTime: START + 1,
          outcome: 'failed',
          message: 'start failed: QEMU exited with code 1',
        },
        {
          id: CREATED.upid,
          type: 'qmcreate',
          subject: '101',
          user: 'svc@pve!token',
          node: 'pve1',
          startTime: START - 3600,
          endTime: START - 3590,
          outcome: 'ok',
        },
      ],
    });
    // The tasks about this guest, finished and running, and no more than fit.
    expect(query('/nodes/pve1/tasks')).toEqual({
      limit: String(TASK_LIMIT),
      source: 'all',
      vmid: '101',
    });
    expect(query('/cluster/resources')).toEqual({ type: 'vm' });
    expect(proxmox.requests.every(r => r.method === 'GET')).toBe(true);
    expect(proxmox.requests).toHaveLength(2);

    // A container on another node, to which nothing was ever done.
    await expect(
      service.getTasks({ kind: 'guest', vmid: 201 }),
    ).resolves.toEqual({
      type: 'container',
      vmid: 201,
      node: 'pve2',
      errorsOnly: false,
      tasks: [],
    });
  });

  it('lists all tasks of a node, or only those that did not succeed', async () => {
    const { service, query } = setup([SHELL, FAILED_START]);

    const all = await service.getTasks({ kind: 'node', node: 'pve1' });
    expect(all).toMatchObject({
      type: 'node',
      node: 'pve1',
      errorsOnly: false,
    });
    expect(all).not.toHaveProperty('vmid');
    expect(
      all.tasks.map(task => [task.type, task.subject, task.outcome]),
    ).toEqual([
      // A task about nothing in particular has no subject.
      ['vncshell', undefined, 'ok'],
      ['qmstart', '101', 'failed'],
    ]);
    expect(query('/nodes/pve1/tasks')).toEqual({
      limit: String(TASK_LIMIT),
      source: 'all',
    });
    expect(query('/cluster/resources')).toEqual({ type: 'node' });

    // Proxmox is asked for the failures, so they are found behind any number
    // of tasks that worked.
    const failed = await service.getTasks(
      { kind: 'node', node: 'pve1' },
      { errorsOnly: true },
    );
    expect(failed.errorsOnly).toBe(true);
    expect(query('/nodes/pve1/tasks')).toEqual({
      limit: String(TASK_LIMIT),
      source: 'all',
      errors: '1',
    });
  });

  it('tells warnings and unexplained ends apart from success', () => {
    const base = { upid: 'UPID:x', type: 'vzdump', starttime: 1, endtime: 2 };
    expect(toTask({ ...base, status: 'WARNINGS: 2' }, 'pve1')).toMatchObject({
      outcome: 'warning',
      message: 'WARNINGS: 2',
    });
    expect(toTask({ ...base, status: 'OK' }, 'pve1')).not.toHaveProperty(
      'message',
    );
    // Ended, and Proxmox does not say how.
    expect(toTask(base, 'pve1')).toMatchObject({
      outcome: 'failed',
      message: 'The task ended without a result',
    });
    expect(
      toTask({ ...base, status: 'unexpected status' }, 'pve1'),
    ).toMatchObject({ outcome: 'failed', message: 'unexpected status' });
  });

  it('fails for a guest or node that does not exist, before asking for tasks', async () => {
    const { proxmox, service } = setup();
    await expect(
      service.getTasks({ kind: 'guest', vmid: 999 }),
    ).rejects.toMatchObject({
      name: 'NotFoundError',
      message:
        'Proxmox connection "Homelab" has no virtual machine or container with the id 999',
    });
    await expect(
      service.getTasks({ kind: 'node', node: 'nope' }),
    ).rejects.toMatchObject({
      name: 'NotFoundError',
      message: 'Proxmox connection "Homelab" has no node named "nope"',
    });
    expect(proxmox.requests.map(r => r.path)).toEqual([
      '/cluster/resources',
      '/cluster/resources',
    ]);
  });
});
