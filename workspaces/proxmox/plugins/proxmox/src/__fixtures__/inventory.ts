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
  ProxmoxInventory,
  ProxmoxInventoryGuest,
} from '@backstage-community/plugin-proxmox-common';

const GIB = 1024 ** 3;

const homelab = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
  webUrl: 'https://pve.example.com:8006',
};
const office = {
  connectionTitle: 'Office',
  instance: 'office.example.com:8006',
  webUrl: 'https://office.example.com:8006',
};

const guest = (
  base: typeof homelab,
  values: Partial<ProxmoxInventoryGuest> & { vmid: number; name: string },
): ProxmoxInventoryGuest => ({
  ...base,
  type: 'vm',
  node: 'pve1',
  status: 'running',
  template: false,
  tags: [],
  entityRefs: [],
  ...values,
});

/** Two instances: a cluster with two nodes and five guests, and a standalone node. */
export const inventory: ProxmoxInventory = {
  instances: [
    {
      ...homelab,
      version: '8.4.1',
      clusterName: 'lab',
      nodeCount: 2,
      onlineNodeCount: 1,
      vmCount: 3,
      containerCount: 2,
      cpu: 0.5,
      cpus: 16,
      memory: { used: 16 * GIB, total: 64 * GIB },
      storage: { used: 950 * GIB, total: 1000 * GIB },
      entityRefs: ['resource:default/pve.example.com-8006'],
    },
    {
      ...office,
      version: '9.0.3',
      nodeCount: 1,
      onlineNodeCount: 1,
      vmCount: 0,
      containerCount: 1,
      entityRefs: [],
    },
  ],
  nodes: [
    {
      ...homelab,
      node: 'pve1',
      status: 'online',
      cpu: 0.5,
      cpus: 16,
      memory: { used: 16 * GIB, total: 64 * GIB },
      disk: { used: 80 * GIB, total: 100 * GIB },
      uptime: 86400,
      entityRefs: ['resource:default/pve.example.com-8006-pve1'],
    },
    { ...homelab, node: 'pve2', status: 'offline', entityRefs: [] },
    {
      ...office,
      node: 'office1',
      status: 'online',
      cpu: 0.25,
      cpus: 4,
      memory: { used: 2 * GIB, total: 8 * GIB },
      uptime: 3600,
      entityRefs: [],
    },
  ],
  storages: [
    {
      ...homelab,
      webUrl: 'https://pve.example.com:8006/#v1:0:=storage%2Fpve1%2Flocal',
      storage: 'local',
      nodes: ['pve1'],
      shared: false,
      type: 'dir',
      content: ['backup', 'iso', 'vztmpl'],
      status: 'available',
      usage: { used: 10 * GIB, total: 100 * GIB },
    },
    // Not available: no sizes.
    {
      ...homelab,
      webUrl: 'https://pve.example.com:8006/#v1:0:=storage%2Fpve2%2Flocal',
      storage: 'local',
      nodes: ['pve2'],
      shared: false,
      content: [],
      status: 'unknown',
    },
    // Shared, and nearly full.
    {
      ...homelab,
      webUrl: 'https://pve.example.com:8006/#v1:0:=storage%2Fpve1%2Fnfs',
      storage: 'nfs',
      nodes: ['pve1', 'pve2'],
      shared: true,
      type: 'nfs',
      content: ['images', 'rootdir'],
      status: 'available',
      usage: { used: 921.6 * GIB, total: 1024 * GIB },
    },
    {
      ...office,
      webUrl: 'https://office.example.com:8006/#v1:0:=storage%2Foffice1%2Ftank',
      storage: 'tank',
      nodes: ['office1'],
      shared: false,
      type: 'zfspool',
      content: ['images', 'rootdir'],
      status: 'available',
      usage: { used: 2 * GIB, total: 8 * GIB },
    },
  ],
  guests: [
    guest(homelab, {
      vmid: 100,
      name: 'web-01',
      ownerRefs: ['group:default/team-a'],
      backupJob: true,
      tags: ['web', 'prod'],
      cpu: 0.125,
      cpus: 4,
      memory: { used: GIB, total: 4 * GIB },
      uptime: 7200,
      entityRefs: [
        'component:default/shop',
        'resource:default/pve.example.com-8006-100',
      ],
    }),
    guest(homelab, {
      vmid: 101,
      name: 'db-01',
      ownerRefs: ['group:default/ops', 'group:default/team-a'],
      backupJob: false,
      status: 'stopped',
      tags: ['db', 'prod'],
      cpus: 8,
      memory: { used: 0, total: 16 * GIB },
      entityRefs: ['resource:default/pve.example.com-8006-101'],
    }),
    guest(homelab, {
      vmid: 201,
      name: 'cache-01',
      backupJob: false,
      type: 'container',
      node: 'pve2',
      status: 'stopped',
      tags: ['cache', 'dev'],
      cpus: 1,
      memory: { used: 0, total: GIB / 2 },
    }),
    guest(homelab, {
      vmid: 202,
      name: 'web-proxy',
      ownerRefs: ['user:default/jane'],
      backupJob: true,
      type: 'container',
      node: 'pve2',
      tags: ['web'],
      cpu: 0.5,
      cpus: 2,
      memory: { used: GIB, total: 2 * GIB },
      disk: { used: 2 * GIB, total: 8 * GIB },
      uptime: 600,
    }),
    guest(homelab, {
      vmid: 900,
      name: 'debian-12',
      status: 'stopped',
      template: true,
      cpus: 2,
      memory: { used: 0, total: 2 * GIB },
    }),
    guest(office, {
      vmid: 100,
      name: 'files',
      type: 'container',
      node: 'office1',
      tags: ['prod'],
      cpu: 0.1,
      cpus: 2,
      memory: { used: 6 * GIB, total: 8 * GIB },
      uptime: 86400,
    }),
  ],
};
