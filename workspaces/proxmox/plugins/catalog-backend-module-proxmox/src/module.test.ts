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

import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import {
  catalogProcessingExtensionPoint,
  EntityProvider,
} from '@backstage/plugin-catalog-node';
import { ProxmoxFetch } from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { createCatalogModuleProxmox } from './module';

const token = (tokenId: string, extra?: object) => ({
  method: 'token',
  tokenId,
  secret: `${tokenId}-secret`,
  ...extra,
});

const allTypes = { instances: true, nodes: true, vms: true, containers: true };

/** Starts the module against fake Proxmox instances, keyed by host. */
async function start(options: {
  proxmox?: object;
  connections?: object[];
  instances?: Record<string, FakeProxmox>;
}) {
  const requestedHosts: string[] = [];
  const fetchApi: ProxmoxFetch = async (url, init) => {
    const host = new URL(url).host;
    requestedHosts.push(host);
    const instance = options.instances?.[host];
    if (!instance) {
      throw new Error(`connect ECONNREFUSED ${host}`);
    }
    return instance.fetch(url, init);
  };

  const providers: EntityProvider[] = [];
  const logger = mockServices.logger.mock();
  logger.child.mockReturnValue(logger);
  const schedules: unknown[] = [];

  await startTestBackend({
    extensionPoints: [
      [
        catalogProcessingExtensionPoint,
        {
          addEntityProvider: (...added: EntityProvider[]) =>
            providers.push(...added),
        },
      ],
    ],
    features: [
      createCatalogModuleProxmox({ fetchApi }),
      mockServices.rootConfig.factory({
        data: {
          catalog: { providers: { proxmox: options.proxmox } },
          connections: options.connections ?? [],
        },
      }),
      logger.factory,
      // Runs a task as soon as a provider is connected.
      mockServices.scheduler.mock({
        createScheduledTaskRunner: schedule => {
          schedules.push(schedule);
          return {
            run: async task => {
              await task.fn(new AbortController().signal);
            },
          };
        },
      }).factory,
    ],
  });

  /** Connects every provider and returns the entity names each one applied. */
  const ingest = async () => {
    const applied: Record<string, string[] | undefined> = {};
    for (const provider of providers) {
      const applyMutation = jest.fn();
      await provider.connect({ applyMutation, refresh: jest.fn() });
      applied[provider.getProviderName()] =
        applyMutation.mock.calls[0]?.[0].entities.map(
          (deferred: { entity: { metadata: { name: string } } }) =>
            deferred.entity.metadata.name,
        );
    }
    return applied;
  };

  const logged = (level: 'info' | 'error') =>
    logger[level].mock.calls.map(call => call[0]).join('\n');

  return { providers, ingest, logged, requestedHosts, schedules };
}

const instance = (vmid: number) =>
  FakeProxmox.create().on('GET', '/cluster/resources', {
    data: [
      { type: 'node', node: 'pve1' },
      { type: 'qemu', vmid, node: 'pve1' },
      { type: 'lxc', vmid: vmid + 1, node: 'pve1' },
    ],
  });

describe('catalogModuleProxmox', () => {
  it('ingests every connection offered to the catalog, independently of the others', async () => {
    const one = instance(100);
    const { providers, ingest, logged, schedules } = await start({
      proxmox: { vms: true },
      connections: [
        {
          type: 'proxmox',
          title: 'One',
          baseUrl: 'https://one.example.com:8006',
          auth: [
            { method: 'password', username: 'alice@pve', password: 'pw' },
            token('audit@pve!catalog', { match: { plugins: ['catalog'] } }),
            token('root@pam!actions', { match: { plugins: ['proxmox'] } }),
          ],
        },
        {
          type: 'proxmox',
          title: 'Unreachable',
          baseUrl: 'https://two.example.com:8006',
          auth: [token('audit@pve!two')],
        },
        {
          type: 'proxmox',
          title: 'Actions only',
          baseUrl: 'https://three.example.com:8006',
          match: { plugins: ['proxmox'] },
          auth: [token('root@pam!three')],
        },
        { type: 'github', host: 'github.com' },
      ],
      instances: { 'one.example.com:8006': one },
    });

    expect(providers.map(provider => provider.getProviderName())).toEqual([
      'proxmox:one.example.com-8006',
      'proxmox:two.example.com-8006',
    ]);
    expect(schedules).toEqual([
      expect.objectContaining({ frequency: { minutes: 30 } }),
      expect.objectContaining({ frequency: { minutes: 30 } }),
    ]);

    // The unreachable instance applies nothing, the other one is ingested.
    expect(await ingest()).toEqual({
      'proxmox:one.example.com-8006': ['one.example.com-8006-100'],
      'proxmox:two.example.com-8006': undefined,
    });

    // Token auth scoped to the catalog wins over password and over the
    // token scoped to the actions.
    expect(one.requests).toHaveLength(1);
    expect(one.requests[0].headers.Authorization).toBe(
      'PVEAPIToken=audit@pve!catalog=audit@pve!catalog-secret',
    );

    expect(logged('error')).toMatch(
      /Proxmox connection "Unreachable".*ECONNREFUSED/,
    );
    expect(logged('error')).not.toMatch(/"One"/);
  });

  it('ingests the enabled types of several instances with the configured schedule', async () => {
    const { ingest, schedules } = await start({
      proxmox: {
        ...allTypes,
        containers: false,
        schedule: { frequency: { hours: 2 }, timeout: { minutes: 1 } },
      },
      connections: [
        {
          type: 'proxmox',
          title: 'One',
          baseUrl: 'https://one.example.com:8006',
          auth: [token('audit@pve!one')],
        },
        {
          type: 'proxmox',
          title: 'Two',
          baseUrl: 'https://two.example.com:8006',
          auth: [{ method: 'password', username: 'bob@pve', password: 'pw' }],
        },
      ],
      instances: {
        'one.example.com:8006': instance(100),
        'two.example.com:8006': instance(100).on('POST', '/access/ticket', {
          data: { ticket: 'ticket', CSRFPreventionToken: 'csrf' },
        }),
      },
    });

    expect(schedules).toEqual([
      { frequency: { hours: 2 }, timeout: { minutes: 1 } },
      { frequency: { hours: 2 }, timeout: { minutes: 1 } },
    ]);
    expect(await ingest()).toEqual({
      'proxmox:one.example.com-8006': [
        'one.example.com-8006',
        'one.example.com-8006-100',
        'one.example.com-8006-pve1',
      ],
      'proxmox:two.example.com-8006': [
        'two.example.com-8006',
        'two.example.com-8006-100',
        'two.example.com-8006-pve1',
      ],
    });
  });

  it.each([
    ['the configuration block is absent', undefined],
    ['every type is disabled', { vms: false, owner: 'group:default/infra' }],
  ])('registers nothing and sends no request when %s', async (_, proxmox) => {
    const { providers, logged, requestedHosts } = await start({
      proxmox,
      connections: [
        {
          type: 'proxmox',
          baseUrl: 'https://one.example.com:8006',
          auth: [token('audit@pve!one')],
        },
      ],
      instances: { 'one.example.com:8006': instance(100) },
    });

    expect(providers).toEqual([]);
    expect(requestedHosts).toEqual([]);
    expect(logged('info')).toMatch(/Proxmox catalog ingestion is disabled/);
  });

  it('registers nothing when no connection is offered to the catalog', async () => {
    const { providers, logged, requestedHosts } = await start({
      proxmox: allTypes,
      connections: [
        {
          type: 'proxmox',
          baseUrl: 'https://one.example.com:8006',
          match: { plugins: ['proxmox'] },
          auth: [token('root@pam!actions')],
        },
      ],
    });

    expect(providers).toEqual([]);
    expect(requestedHosts).toEqual([]);
    expect(logged('info')).toMatch(
      /No Proxmox connection is available for catalog ingestion/,
    );
  });

  it('ingests only the guests matching the configured tags', async () => {
    const { ingest } = await start({
      proxmox: { vms: ['prod'], containers: ['dev', 'prod'] },
      connections: [
        {
          type: 'proxmox',
          baseUrl: 'https://one.example.com:8006',
          auth: [token('audit@pve!one')],
        },
      ],
      instances: {
        'one.example.com:8006': FakeProxmox.create().on(
          'GET',
          '/cluster/resources',
          {
            data: [
              { type: 'qemu', vmid: 101, tags: 'web;dev' },
              { type: 'qemu', vmid: 102, tags: 'db;prod' },
              { type: 'lxc', vmid: 201, tags: 'cache;dev' },
              { type: 'lxc', vmid: 203 },
            ],
          },
        ),
      },
    });

    expect(await ingest()).toEqual({
      'proxmox:one.example.com-8006': [
        'one.example.com-8006-102',
        'one.example.com-8006-201',
      ],
    });
  });

  it('fails startup on a non-boolean type option', async () => {
    await expect(start({ proxmox: { vms: 'sometimes' } })).rejects.toThrow(
      /catalog\.providers\.proxmox\.vms/,
    );
  });
});
