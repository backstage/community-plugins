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

import { mockServices } from '@backstage/backend-test-utils';
import { Entity } from '@backstage/catalog-model';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import {
  connectionHost,
  DefaultProxmoxConnectionsService,
  ProxmoxClient,
  resolveProxmoxConnections,
} from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { ProxmoxChoicesService } from '../ProxmoxChoicesService';
import { ProxmoxDetailsService } from '../ProxmoxDetailsService';
import { ProxmoxInventoryService } from '../ProxmoxInventoryService';
import { ProxmoxGuestInfoService } from '../ProxmoxGuestInfoService';
import { ProxmoxGuestProtectionService } from '../ProxmoxGuestProtectionService';
import { ProxmoxHealthService } from '../ProxmoxHealthService';
import { ProxmoxPermissionResources } from '../ProxmoxPermissionResources';
import { ProxmoxPowerService } from '../ProxmoxPowerService';
import { ProxmoxCapacityService } from '../ProxmoxCapacityService';
import { ProxmoxMaintenanceService } from '../ProxmoxMaintenanceService';
import { ProxmoxReportService } from '../ProxmoxReportService';
import { ProxmoxTasksService } from '../ProxmoxTasksService';
import { ProxmoxUsageHistoryService } from '../ProxmoxUsageHistoryService';

export const SECRET = 'very-secret-token';
export const GIB = 1024 ** 3;

export const connection = (title: string, host: string) => ({
  type: 'proxmox',
  title,
  baseUrl: `https://${host}`,
  auth: [{ method: 'token', tokenId: 'root@pam!t', secret: SECRET }],
});

export const HOMELAB = connection('Homelab', 'pve.example.com:8006');
export const OFFICE = connection('Office', 'office.example.com:8006');

export const entity = (
  kind: string,
  name: string,
  annotations?: Record<string, string>,
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind,
  metadata: { name, namespace: 'default', annotations },
  spec: { type: 'service', owner: 'me', lifecycle: 'production' },
});

/** The history of a running virtual machine, newest row first. */
export const GUEST_RRD = [
  {
    time: 1_800_000_060,
    cpu: 0.5,
    maxcpu: 4,
    mem: 2 * GIB,
    maxmem: 4 * GIB,
    disk: 0,
    maxdisk: 32 * GIB,
    netin: 2000,
    netout: 1000,
    diskread: 4096,
    diskwrite: 8192,
  },
  {
    time: 1_800_000_000,
    cpu: 0.25,
    maxcpu: 4,
    mem: GIB,
    maxmem: 4 * GIB,
    disk: 0,
    maxdisk: 32 * GIB,
    netin: 1000,
    netout: 500,
    diskread: 0,
    diskwrite: 0,
  },
];

/** The history of a node with 8 CPUs, as Proxmox VE 9 records it. */
export const NODE_RRD = [
  {
    time: 1_800_000_000,
    cpu: 0.5,
    maxcpu: 8,
    iowait: 0.02,
    loadavg: 1.5,
    memused: 8 * GIB,
    memtotal: 32 * GIB,
    swapused: 0,
    swaptotal: 8 * GIB,
    rootused: 10 * GIB,
    roottotal: 100 * GIB,
    netin: 3000,
    netout: 4000,
    // Fields this plugin does not use.
    memavailable: 24 * GIB,
    pressurecpusome: 0.1,
  },
  {
    time: 1_800_000_060,
    cpu: 0.75,
    maxcpu: 8,
    memused: 9 * GIB,
    memtotal: 32 * GIB,
  },
];

/** A cluster named `lab`: two nodes, one of them offline, and four guests. */
export function homelabProxmox() {
  return (
    FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          {
            type: 'node',
            node: 'pve1',
            status: 'online',
            cpu: 0.1,
            maxcpu: 8,
            mem: 8 * GIB,
            maxmem: 32 * GIB,
            disk: 10 * GIB,
            maxdisk: 100 * GIB,
            uptime: 1000,
          },
          { type: 'node', node: 'pve2', status: 'offline', cpu: 0, maxcpu: 0 },
          {
            type: 'qemu',
            vmid: 100,
            name: 'web-01',
            node: 'pve1',
            status: 'running',
            tags: 'web;prod',
            cpu: 0.25,
            maxcpu: 4,
            mem: GIB,
            maxmem: 4 * GIB,
            uptime: 3600,
          },
          {
            type: 'qemu',
            vmid: 900,
            name: 'debian',
            node: 'pve1',
            status: 'stopped',
            template: 1,
            maxcpu: 2,
            mem: 0,
            maxmem: 2 * GIB,
          },
          {
            type: 'lxc',
            vmid: 201,
            name: 'dns',
            node: 'pve2',
            status: 'stopped',
            disk: 2 * GIB,
            maxdisk: 8 * GIB,
          },
          {
            type: 'storage',
            node: 'pve1',
            storage: 'local',
            status: 'available',
            plugintype: 'dir',
            content: 'vztmpl,iso,backup',
            disk: 10 * GIB,
            maxdisk: 100 * GIB,
          },
          // The same shared storage, reported by both nodes.
          {
            type: 'storage',
            node: 'pve1',
            storage: 'nfs',
            shared: 1,
            status: 'available',
            plugintype: 'nfs',
            content: 'images',
            disk: 200 * GIB,
            maxdisk: 1024 * GIB,
          },
          {
            type: 'storage',
            node: 'pve2',
            storage: 'nfs',
            shared: 1,
            status: 'available',
            plugintype: 'nfs',
            content: 'images',
            disk: 200 * GIB,
            maxdisk: 1024 * GIB,
          },
          // A storage that is not available has no sizes.
          { type: 'storage', node: 'pve2', storage: 'local' },
          { type: 'pool', pool: 'prod' },
        ],
      })
      // The container and the template are in no backup job.
      .on('GET', '/cluster/backup-info/not-backed-up', {
        data: [
          { vmid: 201, type: 'lxc', name: 'dns' },
          { vmid: 900, type: 'qemu', name: 'debian' },
        ],
      })
      .on('GET', '/version', { data: { version: '8.4.1', release: '8.4' } })
      .on('GET', '/cluster/status', {
        data: [
          { type: 'cluster', name: 'lab' },
          { type: 'node', name: 'pve1' },
        ],
      })
      .on('GET', '/nodes/pve1/qemu/100/status/current', {
        data: { status: 'running', cpus: 4 },
      })
      .on('GET', '/nodes/pve1/qemu/100/config', { data: { cores: 4 } })
      .on('GET', '/nodes/pve1/status', { data: { cpu: 0.5, uptime: 86400 } })
      .on('GET', '/nodes/pve1/qemu/100/rrddata', { data: GUEST_RRD })
      .on('GET', '/nodes/pve1/rrddata', { data: NODE_RRD })
      // An offline node has no history to give.
      .on('GET', '/nodes/pve2/rrddata', {
        status: 595,
        raw: 'no route to host',
      })
  );
}

/**
 * Guests for groups: three tagged `shop` on two nodes and in two pools, one
 * of them stopped and without a readable history, an untagged guest and a
 * tagged template.
 */
export function shopProxmox() {
  return (
    FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          {
            type: 'lxc',
            vmid: 201,
            name: 'cache-01',
            node: 'pve1',
            status: 'running',
            tags: 'shop',
            pool: 'pool-dev',
            cpu: 0.25,
            maxcpu: 2,
            mem: GIB / 2,
            maxmem: GIB,
            disk: 2 * GIB,
            maxdisk: 8 * GIB,
          },
          {
            type: 'qemu',
            vmid: 101,
            name: 'web-01',
            node: 'pve1',
            status: 'running',
            tags: 'shop;web',
            pool: 'pool-prod',
            cpu: 0.5,
            maxcpu: 2,
            mem: GIB,
            maxmem: 2 * GIB,
          },
          {
            type: 'qemu',
            vmid: 102,
            name: 'db-01',
            node: 'pve2',
            status: 'stopped',
            tags: 'Shop;db',
            pool: 'pool-prod',
            cpu: 0,
            maxcpu: 2,
            mem: 0,
            maxmem: 2 * GIB,
          },
          { type: 'qemu', vmid: 300, name: 'other', node: 'pve1', maxcpu: 1 },
          {
            type: 'qemu',
            vmid: 900,
            name: 'debian',
            node: 'pve1',
            status: 'stopped',
            template: 1,
            tags: 'shop',
            pool: 'pool-prod',
          },
        ],
      })
      .on('GET', '/version', { data: { version: '8.4.1' } })
      .on('GET', '/nodes/pve2/qemu/102/status/current', {
        data: { status: 'stopped', cpus: 2 },
      })
      .on('GET', '/nodes/pve2/qemu/102/config', { data: { cores: 2 } })
      .on('GET', '/nodes/pve1/qemu/300/status/current', {
        data: { status: 'running' },
      })
      .on('GET', '/nodes/pve1/qemu/300/config', { data: {} })
      .on('GET', '/nodes/pve1/qemu/101/rrddata', { data: GUEST_RRD })
      .on('GET', '/nodes/pve1/lxc/201/rrddata', {
        data: [
          {
            time: 1_800_000_000,
            cpu: 0.75,
            maxcpu: 4,
            mem: GIB,
            maxmem: 4 * GIB,
            netin: 100,
            netout: 50,
          },
        ],
      })
      // The node of the stopped guest cannot be reached.
      .on('GET', '/nodes/pve2/qemu/102/rrddata', {
        status: 595,
        raw: 'no route to host',
      })
  );
}

/** A standalone node with one container. */
export function officeProxmox() {
  return FakeProxmox.create()
    .on('GET', '/cluster/resources', {
      data: [
        { type: 'node', node: 'office1', status: 'online', maxcpu: 4 },
        {
          type: 'lxc',
          vmid: 100,
          name: 'files',
          node: 'office1',
          status: 'running',
          tags: 'prod',
        },
      ],
    })
    .on('GET', '/version', { data: { version: '9.0.3' } })
    .on('GET', '/cluster/status', {
      data: [{ type: 'node', name: 'office1' }],
    });
}

/**
 * Builds the details and inventory services for the given connections, each
 * answered by its own fake Proxmox, selected by connection title.
 */
export function createInventory(options: {
  connections: Array<ReturnType<typeof connection>>;
  proxmox: Record<string, FakeProxmox>;
  entities?: Entity[];
  /** How long the inventory keeps what it read; nothing when left out. */
  cacheTtlMs?: number;
  /** The clock of that cache. */
  now?: () => number;
}) {
  const resolved = resolveProxmoxConnections({
    config: mockServices.rootConfig({
      data: { connections: options.connections },
    }),
    pluginId: 'proxmox',
  });
  const catalog = catalogServiceMock({ entities: options.entities ?? [] });
  const logger = mockServices.logger.mock();
  const details = new ProxmoxDetailsService({
    connections: DefaultProxmoxConnectionsService.create(resolved),
    logger,
    createClient: clientOptions =>
      ProxmoxClient.create({
        ...clientOptions,
        fetchApi: options.proxmox[clientOptions.connection.title].fetch,
      }),
  });
  const instances = resolved.map(c => ({
    title: c.title,
    host: connectionHost(c),
  }));
  const inventory = new ProxmoxInventoryService({
    instances,
    details,
    catalog,
    logger,
    cacheTtlMs: options.cacheTtlMs,
    now: options.now,
  });
  const reports = new ProxmoxReportService({
    inventory,
    details,
    instances,
    logger,
    now: () => new Date('2026-12-19T10:00:00Z'),
  });
  const capacity = new ProxmoxCapacityService({
    inventory,
    details,
    logger,
    now: () => new Date('2026-12-19T10:00:00Z'),
  });
  const maintenance = new ProxmoxMaintenanceService({
    inventory,
    details,
    logger,
    now: () => new Date('2026-12-19T10:00:00Z'),
  });
  const choices = new ProxmoxChoicesService({
    instances,
    details,
    inventory,
    logger,
    cacheTtlMs: options.cacheTtlMs,
    now: options.now,
  });
  const usage = new ProxmoxUsageHistoryService({ details });
  // The clock moves with every wait, so no test waits for real.
  let clock = 0;
  const power = new ProxmoxPowerService({
    details,
    sleep: async ms => {
      clock += ms;
    },
    now: () => clock,
  });
  const requests = () =>
    Object.values(options.proxmox).flatMap(fake => fake.requests);
  const guestInfo = new ProxmoxGuestInfoService({ details });
  const protection = new ProxmoxGuestProtectionService({ details });
  const tasks = new ProxmoxTasksService({ details });
  const health = new ProxmoxHealthService({ details });
  const resources = new ProxmoxPermissionResources({ details, logger });
  return {
    catalog,
    details,
    inventory,
    usage,
    power,
    guestInfo,
    protection,
    tasks,
    health,
    reports,
    capacity,
    maintenance,
    choices,
    resources,
    logger,
    requests,
  };
}
