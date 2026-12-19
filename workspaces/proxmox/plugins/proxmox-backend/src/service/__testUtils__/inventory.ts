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
import { ProxmoxDetailsService } from '../ProxmoxDetailsService';
import { ProxmoxInventoryService } from '../ProxmoxInventoryService';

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

/** A cluster named `lab`: two nodes, one of them offline, and four guests. */
export function homelabProxmox() {
  return FakeProxmox.create()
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
        },
        { type: 'storage', node: 'pve1', storage: 'local' },
        { type: 'pool', pool: 'prod' },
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
    .on('GET', '/nodes/pve1/status', { data: { cpu: 0.5, uptime: 86400 } });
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
  const inventory = new ProxmoxInventoryService({
    instances: resolved.map(c => ({ title: c.title, host: connectionHost(c) })),
    details,
    catalog,
    logger,
  });
  const requests = () =>
    Object.values(options.proxmox).flatMap(fake => fake.requests);
  return { catalog, details, inventory, logger, requests };
}
