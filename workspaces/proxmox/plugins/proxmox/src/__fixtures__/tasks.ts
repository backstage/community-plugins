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

import { ProxmoxTaskList } from '@backstage-community/plugin-proxmox-common';

/** The moment the tasks below are looked at. */
export const TASKS_NOW = 1_797_700_000;

/** A virtual machine that was created, failed to start, and is backed up. */
export const guestTasks: ProxmoxTaskList = {
  type: 'vm',
  vmid: 100,
  node: 'pve1',
  errorsOnly: false,
  tasks: [
    {
      id: 'UPID:pve1:00003BBC:006A267E:6B26B10B:vzdump:100:root@pam:',
      type: 'vzdump',
      subject: '100',
      user: 'root@pam',
      node: 'pve1',
      startTime: TASKS_NOW - 90,
      outcome: 'running',
    },
    {
      id: 'UPID:pve1:000017AA:005DB4AF:6B26912F:qmstart:100:alice@pve:',
      type: 'qmstart',
      subject: '100',
      user: 'alice@pve',
      node: 'pve1',
      startTime: TASKS_NOW - 3 * 3600,
      endTime: TASKS_NOW - 3 * 3600 + 2,
      outcome: 'failed',
      message: 'start failed: QEMU exited with code 1',
    },
    {
      id: 'UPID:pve1:000017AB:005DB4B0:6B269130:vzdump:100:root@pam:',
      type: 'vzdump',
      subject: '100',
      user: 'root@pam',
      node: 'pve1',
      startTime: TASKS_NOW - 26 * 3600,
      endTime: TASKS_NOW - 26 * 3600 + 754,
      outcome: 'warning',
      message: 'WARNINGS: 2',
    },
    {
      id: 'UPID:pve1:0000020F:0047C97E:6B265912:qmcreate:100:svc@pve!backstage:',
      type: 'qmcreate',
      subject: '100',
      user: 'svc@pve!backstage',
      node: 'pve1',
      startTime: TASKS_NOW - 30 * 86400,
      endTime: TASKS_NOW - 30 * 86400 + 4,
      outcome: 'ok',
    },
  ],
};

/** The same, asked for failures only. */
export const failedGuestTasks: ProxmoxTaskList = {
  ...guestTasks,
  errorsOnly: true,
  tasks: guestTasks.tasks.filter(task => task.outcome === 'failed'),
};

/** A node: shell sessions, a container that did not start, an unknown task. */
export const nodeTasks: ProxmoxTaskList = {
  type: 'node',
  node: 'pve1',
  errorsOnly: false,
  tasks: [
    {
      id: 'UPID:pve1:00003BBD:006A267F:6B26B10C:vncshell::root@pam:',
      type: 'vncshell',
      user: 'root@pam',
      node: 'pve1',
      startTime: TASKS_NOW - 600,
      endTime: TASKS_NOW - 300,
      outcome: 'ok',
    },
    {
      id: 'UPID:pve1:00003BBE:006A2680:6B26B10D:vzstart:201:root@pam:',
      type: 'vzstart',
      subject: '201',
      user: 'root@pam',
      node: 'pve1',
      startTime: TASKS_NOW - 7200,
      endTime: TASKS_NOW - 7199,
      outcome: 'failed',
      message: "bridge 'vmbr0' does not exist",
    },
    {
      id: 'UPID:pve1:00003BBF:006A2681:6B26B10E:cephcreateosd:sdb:root@pam:',
      type: 'cephcreateosd',
      subject: 'sdb',
      node: 'pve1',
      startTime: TASKS_NOW - 86400 * 3,
      endTime: TASKS_NOW - 86400 * 3 + 30,
      outcome: 'ok',
    },
  ],
};

/** Nothing was ever done. */
export const noTasks: ProxmoxTaskList = {
  type: 'vm',
  vmid: 100,
  node: 'pve1',
  errorsOnly: false,
  tasks: [],
};
