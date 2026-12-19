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
import {
  ProxmoxClient,
  ProxmoxFetch,
} from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { ProxmoxEntityProvider } from './ProxmoxEntityProvider';

const SECRET = 'very-secret-token';

const connection = {
  type: 'proxmox' as const,
  title: 'Homelab',
  baseUrl: 'https://pve.example.com:8006',
  auth: {
    method: 'token' as const,
    title: 'API Token',
    tokenId: 'audit@pve!catalog',
    secret: SECRET,
  },
};

const inventory = [
  { type: 'node', node: 'pve1', status: 'online' },
  { type: 'qemu', vmid: 100, name: 'web-01', node: 'pve1', status: 'running' },
  { type: 'lxc', vmid: 201, name: 'dns', node: 'pve1', status: 'stopped' },
  { type: 'storage', node: 'pve1', storage: 'local' },
];

const all = { instances: true, nodes: true, vms: true, containers: true };

async function setup(options: {
  fetchApi: ProxmoxFetch;
  types?: Partial<typeof all>;
}) {
  const logger = mockServices.logger.mock();
  const tasks: Array<{ id: string; fn: Function }> = [];
  const provider = new ProxmoxEntityProvider({
    connection,
    client: ProxmoxClient.create({ connection, fetchApi: options.fetchApi }),
    entityOptions: { ...all, ...options.types, owner: 'unknown' },
    logger,
    taskRunner: { run: async task => void tasks.push(task) },
  });
  const catalog = { applyMutation: jest.fn(), refresh: jest.fn() };
  await provider.connect(catalog);
  return { provider, catalog, logger, tasks };
}

function names(catalog: { applyMutation: jest.Mock }, call = 0) {
  return catalog.applyMutation.mock.calls[call][0].entities.map(
    (deferred: { entity: { metadata: { name: string } } }) =>
      deferred.entity.metadata.name,
  );
}

describe('ProxmoxEntityProvider', () => {
  it('replaces the entities of its connection with one inventory request per refresh', async () => {
    const proxmox = FakeProxmox.create().on('GET', '/cluster/resources', {
      data: inventory,
    });
    const { provider, catalog, logger, tasks } = await setup({
      fetchApi: proxmox.fetch,
    });

    expect(provider.getProviderName()).toBe('proxmox:pve.example.com-8006');
    expect(tasks.map(task => task.id)).toEqual([
      'proxmox-provider:pve.example.com-8006:refresh',
    ]);
    expect(catalog.applyMutation).not.toHaveBeenCalled();

    await tasks[0].fn();

    expect(proxmox.requests).toHaveLength(1);
    expect(proxmox.requests[0].headers.Authorization).toBe(
      `PVEAPIToken=audit@pve!catalog=${SECRET}`,
    );
    expect(catalog.applyMutation).toHaveBeenCalledTimes(1);
    expect(catalog.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: [
        'pve.example.com-8006',
        'pve.example.com-8006-100',
        'pve.example.com-8006-201',
        'pve.example.com-8006-pve1',
      ].map(name => ({
        entity: expect.objectContaining({
          kind: 'Resource',
          metadata: expect.objectContaining({ name }),
        }),
        locationKey: 'proxmox:pve.example.com-8006',
      })),
    });
    expect(logger.error).not.toHaveBeenCalled();

    // A guest that was destroyed is left out of the next full mutation.
    proxmox.on('GET', '/cluster/resources', {
      data: inventory.filter(resource => resource.vmid !== 100),
    });
    await provider.refresh();
    expect(names(catalog, 1)).toEqual([
      'pve.example.com-8006',
      'pve.example.com-8006-201',
      'pve.example.com-8006-pve1',
    ]);
  });

  it('leaves a disabled type out of the full mutation', async () => {
    const proxmox = FakeProxmox.create().on('GET', '/cluster/resources', {
      data: inventory,
    });
    const { provider, catalog } = await setup({
      fetchApi: proxmox.fetch,
      types: { containers: false },
    });

    await provider.refresh();

    expect(catalog.applyMutation.mock.calls[0][0].type).toBe('full');
    expect(names(catalog)).toEqual([
      'pve.example.com-8006',
      'pve.example.com-8006-100',
      'pve.example.com-8006-pve1',
    ]);
  });

  it('ingests exactly what the credentials are permitted to see', async () => {
    const proxmox = FakeProxmox.create().on('GET', '/cluster/resources', {
      data: [inventory[1]],
    });
    const { provider, catalog, logger } = await setup({
      fetchApi: proxmox.fetch,
      types: { instances: false },
    });

    await provider.refresh();

    expect(names(catalog)).toEqual(['pve.example.com-8006-100']);
    expect(logger.error).not.toHaveBeenCalled();
  });

  it.each([
    [
      'the instance is unreachable',
      (async () => {
        throw new Error(`connect ECONNREFUSED, sent ${SECRET}`);
      }) as ProxmoxFetch,
      /ECONNREFUSED/,
    ],
    [
      'the credentials are rejected',
      FakeProxmox.create().on('GET', '/cluster/resources', {
        status: 401,
        raw: `invalid token value ${SECRET}`,
      }).fetch,
      /rejected the credentials/,
    ],
  ])(
    'keeps the previous entities and logs a redacted error when %s',
    async (_, fetchApi, expected) => {
      const { provider, catalog, logger } = await setup({ fetchApi });

      await expect(provider.refresh()).resolves.toBeUndefined();

      expect(catalog.applyMutation).not.toHaveBeenCalled();
      expect(logger.error).toHaveBeenCalledTimes(1);
      const message = logger.error.mock.calls[0][0];
      expect(message).toMatch(expected);
      expect(message).toContain('Proxmox connection "Homelab"');
      expect(message).not.toContain(SECRET);
      expect(message).toContain('[REDACTED]');
    },
  );
});
