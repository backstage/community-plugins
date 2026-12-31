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
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';
import { ProxmoxFetch } from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import {
  RegisterCollatorParameters,
  TestPipeline,
} from '@backstage/plugin-search-backend-node';
import { searchIndexRegistryExtensionPoint } from '@backstage/plugin-search-backend-node/alpha';
import { createSearchModuleProxmoxCollator } from './module';

const SECRET = 'do-not-log-this';

const connection = (title: string, host: string, match?: object) => ({
  type: 'proxmox',
  title,
  baseUrl: `https://${host}`,
  auth: [
    { method: 'token', tokenId: 'search@pve!read', secret: SECRET, match },
  ],
});

/** Starts the module against fake Proxmox instances, keyed by host. */
async function start(options: {
  collator?: object;
  connections?: object[];
  instances?: Record<string, FakeProxmox>;
}) {
  const fetchApi: ProxmoxFetch = async (url, init) => {
    const host = new URL(url).host;
    const instance = options.instances?.[host];
    if (!instance) {
      throw new Error(`connect ECONNREFUSED ${host} with ${SECRET}`);
    }
    return instance.fetch(url, init);
  };

  const collators: RegisterCollatorParameters[] = [];
  const logger = mockServices.logger.mock();
  logger.child.mockReturnValue(logger);
  const schedules: unknown[] = [];

  await startTestBackend({
    extensionPoints: [
      [
        searchIndexRegistryExtensionPoint,
        {
          addCollator: (collator: RegisterCollatorParameters) =>
            collators.push(collator),
          addDecorator: jest.fn(),
        },
      ],
    ],
    features: [
      createSearchModuleProxmoxCollator({ fetchApi }),
      mockServices.rootConfig.factory({
        data: {
          search: { collators: { proxmox: options.collator } },
          connections: options.connections ?? [],
        },
      }),
      logger.factory,
      mockServices.scheduler.mock({
        createScheduledTaskRunner: schedule => {
          schedules.push(schedule);
          return { run: jest.fn() };
        },
      }).factory,
    ],
  });

  /** Runs the collator the way the search backend does. */
  const collate = async () => {
    const { documents, error } = await TestPipeline.fromCollator(
      await collators[0].factory.getCollator(),
    ).execute();
    return {
      error: error as Error | undefined,
      documents: documents.map(document => `${document.title}`),
      locations: documents.map(document => document.location),
    };
  };

  const logged = (level: 'info' | 'warn' | 'debug') =>
    logger[level].mock.calls.map(call => call[0]).join('\n');

  return { collators, collate, logged, schedules };
}

const homelab = () =>
  FakeProxmox.create().on('GET', '/cluster/resources', {
    data: [
      { type: 'node', node: 'pve1', status: 'online' },
      { type: 'node', node: 'pve2', status: 'online' },
      { type: 'qemu', vmid: 101, name: 'web-01', node: 'pve1' },
      { type: 'qemu', vmid: 102, name: 'db-01', node: 'pve2' },
      { type: 'lxc', vmid: 201, name: 'cache-01', node: 'pve1' },
      { type: 'storage', storage: 'local', node: 'pve1' },
    ],
  });
const office = () =>
  FakeProxmox.create().on('GET', '/cluster/resources', {
    data: [
      { type: 'node', node: 'office1' },
      { type: 'lxc', vmid: 100, name: 'proxy-01', node: 'office1' },
    ],
  });

const BOTH = [
  connection('Homelab', 'homelab.example.com:8006'),
  connection('Office', 'office.example.com:8006'),
];

describe('searchModuleProxmoxCollator', () => {
  it('indexes the instances, nodes and guests of every connection, guarded by the inventory permission', async () => {
    const instances = {
      'homelab.example.com:8006': homelab(),
      'office.example.com:8006': office(),
    };
    const { collators, collate, logged, schedules } = await start({
      connections: BOTH,
      instances,
    });

    expect(collators).toHaveLength(1);
    const [{ factory }] = collators;
    expect(factory.type).toBe('proxmox');
    expect(factory.visibilityPermission).toBe(proxmoxInventoryReadPermission);
    // Every ten minutes unless configured.
    expect(schedules).toEqual([
      expect.objectContaining({ frequency: { minutes: 10 } }),
    ]);
    expect(logged('info')).toContain(
      'Indexing Proxmox resources for search from 2 connection(s): Homelab, Office',
    );

    const { documents, locations, error } = await collate();
    expect(error).toBeUndefined();
    // Two instances, three nodes, four guests; no storage.
    expect(documents).toEqual([
      'Homelab',
      'pve1',
      'pve2',
      'web-01',
      'db-01',
      'cache-01',
      'Office',
      'office1',
      'proxy-01',
    ]);
    expect(locations[3]).toBe(
      '/proxmox/instances/homelab.example.com%3A8006/guests/101',
    );
    // One read per connection and run, with the token of the connection.
    const requests = instances['homelab.example.com:8006'].requests;
    expect(requests.map(request => request.path)).toEqual([
      '/cluster/resources',
    ]);
    expect(requests[0].headers.Authorization).toContain('search@pve!read');
    expect(logged('debug')).toContain(
      'Indexed 9 Proxmox document(s) from 2 of 2 connection(s)',
    );
  });

  it('takes the schedule and the path of the page from the configuration', async () => {
    const { collate, schedules } = await start({
      collator: {
        schedule: { frequency: { hours: 1 }, timeout: { minutes: 5 } },
        pagePath: '/infrastructure/proxmox/',
      },
      connections: [BOTH[1]],
      instances: { 'office.example.com:8006': office() },
    });

    expect(schedules).toEqual([
      expect.objectContaining({ frequency: { hours: 1 } }),
    ]);
    expect((await collate()).locations).toEqual([
      '/infrastructure/proxmox/instances/office.example.com%3A8006',
      '/infrastructure/proxmox/instances/office.example.com%3A8006/nodes/office1',
      '/infrastructure/proxmox/instances/office.example.com%3A8006/guests/100',
    ]);

    await expect(
      start({ collator: { pagePath: 'proxmox' }, connections: BOTH }),
    ).rejects.toThrow(/search\.collators\.proxmox\.pagePath/);
  });

  it('keeps indexing the other connections when one fails, and fails when all do', async () => {
    const partial = await start({
      connections: BOTH,
      instances: { 'office.example.com:8006': office() },
    });
    const some = await partial.collate();
    expect(some.error).toBeUndefined();
    expect(some.documents).toEqual(['Office', 'office1', 'proxy-01']);
    expect(partial.logged('warn')).toContain(
      'Failed to index Proxmox connection "Homelab"',
    );
    expect(partial.logged('warn')).toContain('ECONNREFUSED');
    expect(partial.logged('warn')).not.toContain(SECRET);

    // No documents and no error would empty the index.
    const down = await start({ connections: BOTH, instances: {} });
    const none = await down.collate();
    expect(none.documents).toEqual([]);
    expect(none.error?.message).toMatch(
      /No Proxmox connection could be indexed.*"Homelab".*"Office"/,
    );
    expect(none.error?.message).not.toContain(SECRET);
  });

  it('indexes only what is available to the search plugin', async () => {
    const instances = {
      'homelab.example.com:8006': homelab(),
      'office.example.com:8006': office(),
    };
    const restricted = await start({
      connections: [
        connection('Homelab', 'homelab.example.com:8006', {
          plugins: ['proxmox'],
        }),
        connection('Office', 'office.example.com:8006', {
          plugins: ['search'],
        }),
      ],
      instances,
    });
    expect((await restricted.collate()).documents).toEqual([
      'Office',
      'office1',
      'proxy-01',
    ]);
    expect(instances['homelab.example.com:8006'].requests).toEqual([]);

    const nothing = await start({
      connections: [
        connection('Homelab', 'homelab.example.com:8006', {
          plugins: ['proxmox'],
        }),
      ],
      instances,
    });
    expect(nothing.collators).toEqual([]);
    expect(nothing.logged('info')).toContain(
      'No Proxmox connection is available for search indexing',
    );
  });
});
