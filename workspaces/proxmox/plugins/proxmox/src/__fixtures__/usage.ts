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
  ProxmoxUsageHistory,
  ProxmoxUsagePoint,
} from '@backstage-community/plugin-proxmox-common';

const GIB = 1024 ** 3;

/** The start of the fixture histories: 2027-01-15 08:00:00 UTC. */
export const HISTORY_START = 1_800_000_000;

/** Ten minutes of a virtual machine with 4 CPUs and 4 GiB that is busy. */
export const guestHistory: ProxmoxUsageHistory = {
  type: 'vm',
  timeframe: 'hour',
  points: Array.from(
    { length: 10 },
    (_, index): ProxmoxUsagePoint => ({
      time: HISTORY_START + index * 60,
      cpu: 0.1 + index * 0.05,
      cpus: 4,
      memoryUsed: GIB + index * 0.1 * GIB,
      memoryTotal: 4 * GIB,
      diskTotal: 32 * GIB,
      netIn: 1000 * (index + 1),
      netOut: 500 * (index + 1),
      diskRead: 4096,
      diskWrite: 8192,
    }),
  ),
};

/** What Proxmox records for a guest that did not run: its totals only. */
export const stoppedHistory: ProxmoxUsageHistory = {
  type: 'container',
  timeframe: 'hour',
  points: Array.from({ length: 10 }, (_, index) => ({
    time: HISTORY_START + index * 60,
    cpus: 2,
    memoryTotal: 2 * GIB,
    diskTotal: 8 * GIB,
  })),
};

/** Ten minutes of a node with 16 CPUs and 64 GiB. */
/** The members of a group taken together; one could not be read. */
export const groupHistory: ProxmoxUsageHistory = {
  ...guestHistory,
  type: 'guests',
  missingGuests: [102],
};

export const nodeHistory: ProxmoxUsageHistory = {
  type: 'node',
  timeframe: 'hour',
  points: Array.from({ length: 10 }, (_, index) => ({
    time: HISTORY_START + index * 60,
    cpu: 0.5,
    cpus: 16,
    ioWait: 0.01,
    loadAverage: 1.25,
    memoryUsed: 16 * GIB,
    memoryTotal: 64 * GIB,
    swapUsed: 0,
    swapTotal: 8 * GIB,
    diskUsed: 10 * GIB,
    diskTotal: 100 * GIB,
    netIn: 3000,
    netOut: 4000,
  })),
};

/** The nodes of a cluster taken together, one of them without a history. */
export const instanceHistory: ProxmoxUsageHistory = {
  ...nodeHistory,
  type: 'instance',
  points: nodeHistory.points.map(({ loadAverage, ...point }) => point),
  missingNodes: ['pve2'],
};
