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

import { ProxmoxInstanceHealth } from '@backstage-community/plugin-proxmox-common';

/** A cluster in which nothing is wrong and one node has updates waiting. */
export const healthyCluster: ProxmoxInstanceHealth = {
  level: 'ok',
  cluster: { name: 'homelab', quorate: true },
  nodes: [
    { node: 'pve1', status: 'online', pendingUpdates: 12 },
    { node: 'pve2', status: 'online', pendingUpdates: 0 },
  ],
  ha: {
    manager: 'pve1',
    services: [
      { id: 'vm:100', state: 'started', node: 'pve1' },
      { id: 'ct:201', state: 'stopped', node: 'pve2' },
    ],
  },
  ceph: { status: 'HEALTH_OK', checks: [] },
  warnings: [],
};

/** A cluster with a node down, services in trouble and Ceph unwell. */
export const troubledCluster: ProxmoxInstanceHealth = {
  level: 'critical',
  cluster: { name: 'homelab', quorate: true },
  nodes: [
    { node: 'pve1', status: 'online', pendingUpdates: 3 },
    { node: 'pve2', status: 'offline' },
    { node: 'pve3', status: 'online' },
  ],
  ha: {
    manager: 'pve1',
    services: [
      { id: 'ct:201', state: 'recovery' },
      { id: 'vm:100', state: 'error', node: 'pve2' },
      { id: 'vm:101', state: 'started', node: 'pve1' },
    ],
  },
  ceph: {
    status: 'HEALTH_WARN',
    checks: [
      { name: 'OSD_DOWN', severity: 'HEALTH_WARN', summary: '1 osds down' },
      { name: 'PG_DEGRADED', severity: 'HEALTH_WARN' },
    ],
  },
  warnings: [
    {
      part: 'updates',
      message:
        'The pending updates of the node pve3 could not be read: apt is busy',
    },
  ],
};

/** A node on its own, read by a connection that may not list updates. */
export const standaloneHealth: ProxmoxInstanceHealth = {
  level: 'ok',
  nodes: [{ node: 'pve', status: 'online' }],
  ha: { services: [] },
  warnings: [
    {
      part: 'updates',
      message:
        'The pending updates are not known: Proxmox lists them only to a connection with the privilege Sys.Modify on the nodes',
    },
  ],
};
