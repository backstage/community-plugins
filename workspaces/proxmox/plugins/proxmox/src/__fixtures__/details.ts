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

import { Entity } from '@backstage/catalog-model';
import {
  ProxmoxGuestDetails,
  ProxmoxGuestGroupDetails,
  ProxmoxInstanceDetails,
  ProxmoxNodeDetails,
} from '@backstage-community/plugin-proxmox-common';

const GIB = 1024 ** 3;

const base = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
};

export const runningVm: ProxmoxGuestDetails = {
  ...base,
  consoleUrl:
    'https://pve.example.com:8006/?console=kvm&novnc=1&vmid=100&vmname=web-01&node=pve1&resize=off&cmd=',
  webUrl: 'https://pve.example.com:8006/#v1:0:=qemu%2F100',
  type: 'vm',
  vmid: 100,
  name: 'web-01',
  node: 'pve1',
  status: 'running',
  template: false,
  tags: ['web', 'prod'],
  cpu: 0.125,
  cpus: 4,
  memory: { used: 1073741824, total: 4294967296 },
  disk: { used: 0, total: 32 * GIB },
  netIn: 3 * 1024 ** 2,
  netOut: 1024 ** 2,
  diskRead: 2 * GIB,
  diskWrite: 512 * 1024 ** 2,
  uptime: 2 * 86400 + 3 * 3600 + 4 * 60,
  haState: 'started',
  config: {
    name: 'web-01',
    cores: 4,
    sockets: 1,
    memory: '4096',
    ostype: 'l26',
    onboot: 1,
    scsi0: 'local-lvm:vm-100-disk-0,iothread=1,size=32G',
    scsi1: 'tank:vm-100-disk-1,size=500G',
    net0: 'virtio=BC:24:11:44:BF:F0,bridge=vmbr0,firewall=1,tag=20',
    smbios1: 'uuid=1086e32f-9670-450c-b683-421089252b4d',
    vmgenid: '73faaf09-2937-4f5e-a550-9e46add1cc3d',
  },
};

export const templateVm: ProxmoxGuestDetails = {
  ...base,
  webUrl: 'https://pve.example.com:8006/#v1:0:=qemu%2F900',
  type: 'vm',
  vmid: 900,
  name: 'debian-12',
  node: 'pve1',
  status: 'stopped',
  template: true,
  tags: [],
  cpu: 0,
  cpus: 2,
  memory: { used: 0, total: 2 * GIB },
  uptime: 0,
  config: { name: 'debian-12', template: 1, cores: 2, memory: 2048 },
};

export const stoppedContainer: ProxmoxGuestDetails = {
  ...base,
  webUrl: 'https://pve.example.com:8006/#v1:0:=lxc%2F201',
  type: 'container',
  vmid: 201,
  name: 'cache-01',
  node: 'pve2',
  status: 'stopped',
  template: false,
  tags: [],
  cpu: 0,
  cpus: 1,
  memory: { used: 0, total: 536870912 },
  swap: { used: 0, total: 268435456 },
  disk: { used: 0, total: 4 * GIB },
  netIn: 0,
  netOut: 0,
  uptime: 0,
  config: {
    hostname: 'cache-01',
    cores: 1,
    memory: 512,
    swap: 256,
    unprivileged: 1,
    rootfs: 'local:201/vm-201-disk-0.raw,size=4G',
    mp0: 'tank:subvol-201-disk-1,mp=/var/lib/data,size=8G',
    net0: 'name=eth0,bridge=vmbr0,ip=dhcp,hwaddr=BC:24:11:00:02:01,type=veth',
  },
};

const guests: ProxmoxNodeDetails['guests'] = [
  {
    type: 'vm',
    vmid: 100,
    name: 'web-01',
    node: 'pve1',
    status: 'running',
    template: false,
    tags: ['web', 'prod'],
    cpu: 0.125,
    cpus: 4,
    memory: { used: GIB, total: 4 * GIB },
  },
  {
    type: 'vm',
    vmid: 900,
    name: 'debian-12',
    node: 'pve1',
    status: 'stopped',
    template: true,
    tags: [],
    cpu: 0,
    cpus: 2,
    memory: { used: 0, total: 2 * GIB },
  },
  {
    type: 'container',
    vmid: 201,
    name: 'cache-01',
    node: 'pve1',
    status: 'stopped',
    template: false,
    tags: ['cache'],
    cpu: 0,
    cpus: 1,
    memory: { used: 0, total: 512 * 1024 ** 2 },
    disk: { used: GIB, total: 4 * GIB },
  },
];

export const onlineNode: ProxmoxNodeDetails = {
  ...base,
  consoleUrl:
    'https://pve.example.com:8006/?console=shell&xtermjs=1&node=pve1&resize=off&cmd=',
  webUrl: 'https://pve.example.com:8006/#v1:0:=node%2Fpve1',
  type: 'node',
  node: 'pve1',
  status: 'online',
  cpu: 0.5,
  cpus: 16,
  memory: { used: 16 * GIB, total: 64 * GIB },
  uptime: 86400,
  pveVersion: 'pve-manager/8.4.1/abc',
  kernelVersion: '6.8.12-1-pve',
  cpuModel: 'AMD EPYC 7302P',
  cpuSockets: 1,
  swap: { used: 0, total: 8 * GIB },
  rootFs: { used: 10 * GIB, total: 100 * GIB },
  loadAverage: [0.5, 0.25, 0.1],
  guests,
};

export const offlineNode: ProxmoxNodeDetails = {
  ...base,
  webUrl: 'https://pve.example.com:8006/#v1:0:=node%2Fpve2',
  type: 'node',
  node: 'pve2',
  status: 'offline',
  guests: [{ ...guests[2], node: 'pve2' }],
};

export const cluster: ProxmoxInstanceDetails = {
  ...base,
  webUrl: 'https://pve.example.com:8006',
  type: 'instance',
  version: '8.4.1',
  clusterName: 'lab',
  nodes: [
    {
      node: 'pve1',
      status: 'online',
      cpu: 0.5,
      cpus: 16,
      memory: { used: 16 * GIB, total: 64 * GIB },
      disk: { used: 80 * GIB, total: 100 * GIB },
      uptime: 86400,
    },
    {
      node: 'pve2',
      status: 'online',
      cpu: 0.25,
      cpus: 8,
      memory: { used: 8 * GIB, total: 32 * GIB },
      uptime: 3600,
    },
    { node: 'pve3', status: 'offline' },
  ],
  vmCount: 5,
  containerCount: 1,
};

/** An entity as the catalog module creates it. */
/** Three guests tagged `shop`, two of them running, on two nodes. */
export const shopGroup: ProxmoxGuestGroupDetails = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
  webUrl: 'https://pve.example.com:8006',
  type: 'guests',
  selector: { tags: ['shop'] },
  guests: [
    {
      type: 'vm',
      vmid: 101,
      name: 'web-01',
      node: 'pve1',
      status: 'running',
      template: false,
      tags: ['shop', 'web'],
      pool: 'pool-prod',
      cpu: 0.5,
      cpus: 2,
      memory: { used: GIB, total: 2 * GIB },
    },
    {
      type: 'vm',
      vmid: 102,
      name: 'db-01',
      node: 'pve2',
      status: 'stopped',
      template: false,
      tags: ['shop', 'db'],
      cpu: 0,
      cpus: 2,
      memory: { used: 0, total: 2 * GIB },
    },
    {
      type: 'container',
      vmid: 201,
      node: 'pve1',
      status: 'running',
      template: false,
      tags: ['shop'],
      cpu: 0.25,
      cpus: 2,
      memory: { used: GIB / 2, total: GIB },
      disk: { used: 2 * GIB, total: 8 * GIB },
    },
  ],
  runningCount: 2,
  cpu: 0.375,
  cpus: 6,
  memory: { used: 1.5 * GIB, total: 5 * GIB },
  disk: { used: 2 * GIB, total: 8 * GIB },
  missing: [],
};

/** A list of ids of which one exists, and it is stopped. */
export const idGroup: ProxmoxGuestGroupDetails = {
  ...shopGroup,
  selector: { vmids: [102, 998, 999] },
  guests: [shopGroup.guests[1]],
  runningCount: 0,
  cpu: undefined,
  cpus: 2,
  memory: { used: 0, total: 2 * GIB },
  disk: undefined,
  missing: [998, 999],
};

/** A selector nothing matches. */
export const emptyGroup: ProxmoxGuestGroupDetails = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
  webUrl: 'https://pve.example.com:8006',
  type: 'guests',
  selector: { tags: ['shop', 'db'], pool: 'pool-prod' },
  guests: [],
  runningCount: 0,
  missing: [],
};

export const ingestedEntity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Resource',
  metadata: {
    name: 'pve.example.com-8006-100',
    annotations: {
      'proxmox.com/instance': 'pve.example.com:8006',
      'proxmox.com/node': 'pve1',
      'proxmox.com/vmid': '100',
    },
  },
  spec: { type: 'proxmox-vm', owner: 'unknown' },
};

/** An entity someone annotated by hand. */
export const annotatedEntity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'shop', annotations: { 'proxmox.com/vmid': '101' } },
  spec: { type: 'service', owner: 'team-a', lifecycle: 'production' },
};

/** An entity that has nothing to do with Proxmox. */
export const unrelatedEntity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'docs',
    annotations: { 'backstage.io/techdocs-ref': 'dir:.' },
  },
  spec: { type: 'website', owner: 'team-a', lifecycle: 'production' },
};
