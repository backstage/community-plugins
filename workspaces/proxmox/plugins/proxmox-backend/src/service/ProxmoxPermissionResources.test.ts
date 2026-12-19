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
  mockCredentials,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { proxmoxConditions } from '@backstage-community/plugin-proxmox-node';
import request from 'supertest';
import { proxmoxPlugin } from '../plugin';
import {
  createInventory,
  HOMELAB,
  homelabProxmox,
  OFFICE,
  officeProxmox,
  shopProxmox,
} from './__testUtils__/inventory';
import {
  defaultPermissionRuleset,
  filterInventory,
} from './ProxmoxPermissionResources';

const HOME = 'pve.example.com:8006';

describe('ProxmoxPermissionResources', () => {
  it('finds instances and nodes by their address, and guests in Proxmox', async () => {
    const { resources, requests } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: shopProxmox() },
    });

    // An instance is known by its title too, and reported by its host.
    await expect(
      resources.find({ kind: 'instance', instance: 'Homelab' }),
    ).resolves.toEqual({ kind: 'instance', instance: HOME, tags: [] });
    // The only connection is meant when none is named.
    await expect(
      resources.find({ kind: 'node', node: 'pve1' }),
    ).resolves.toEqual({
      kind: 'node',
      instance: HOME,
      node: 'pve1',
      tags: [],
    });
    expect(requests()).toHaveLength(0);

    await expect(
      resources.find({ kind: 'guest', instance: HOME, vmid: 102 }),
    ).resolves.toEqual({
      kind: 'guest',
      instance: HOME,
      node: 'pve2',
      vmid: 102,
      pool: 'pool-prod',
      tags: ['Shop', 'db'],
    });
    await expect(
      resources.find({ kind: 'guest', instance: HOME, vmid: 300 }),
    ).resolves.toEqual({
      kind: 'guest',
      instance: HOME,
      node: 'pve1',
      vmid: 300,
      tags: [],
    });
    await expect(
      resources.find({ kind: 'guest', instance: HOME, vmid: 999 }),
    ).resolves.toBeUndefined();
    expect(requests().map(r => `${r.method} ${r.path}?${r.query}`)).toEqual(
      Array(3).fill('GET /cluster/resources?type=vm'),
    );

    // An instance that is not configured is nothing, unless an entity named
    // it: then its author should learn what is wrong.
    await expect(
      resources.find({ kind: 'guest', instance: 'other:8006', vmid: 1 }),
    ).resolves.toBeUndefined();
    await expect(
      resources.find(
        { kind: 'guest', instance: 'other:8006', vmid: 1 },
        { fromAnnotations: true },
      ),
    ).rejects.toThrow(/does not match a configured connection/);
  });

  it('answers references in one read per instance, and with nothing for what it cannot find', async () => {
    const office = officeProxmox();
    const { resources, requests, logger } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: homelabProxmox(), Office: office },
    });

    await expect(
      resources.findByRefs([
        `guest:${HOME}/100`,
        `guest:${HOME}/201`,
        `guest:${HOME}/999`,
        'node:office.example.com:8006/office1',
        `instance:${HOME}`,
        'guest:other.example.com:8006/100',
        'storage:pve.example.com:8006/local',
        'component:default/shop',
      ]),
    ).resolves.toEqual([
      expect.objectContaining({ vmid: 100, tags: ['web', 'prod'] }),
      expect.objectContaining({ vmid: 201, node: 'pve2', tags: [] }),
      undefined,
      {
        kind: 'node',
        instance: 'office.example.com:8006',
        node: 'office1',
        tags: [],
      },
      { kind: 'instance', instance: HOME, tags: [] },
      undefined,
      undefined,
      undefined,
    ]);
    expect(requests().map(r => `${r.method} ${r.path}?${r.query}`)).toEqual([
      'GET /cluster/resources?type=vm',
    ]);
    expect(logger.warn).not.toHaveBeenCalled();

    // A Proxmox that does not answer is a deny for its guests, and is logged.
    office.on('GET', '/cluster/resources', { status: 500, raw: 'down' });
    await expect(
      resources.findByRefs([
        'guest:office.example.com:8006/100',
        `guest:${HOME}/100`,
      ]),
    ).resolves.toEqual([undefined, expect.objectContaining({ vmid: 100 })]);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('guest:office.example.com:8006/100'),
    );
  });

  it('filters an inventory and knows the rules of the plugin', async () => {
    const { inventory } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: homelabProxmox(), Office: officeProxmox() },
    });
    const everything = await inventory.getInventory(
      mockServices.auth().getNoneCredentials() as never,
    );

    const nothing = filterInventory(everything, () => false);
    expect(nothing).toEqual({
      ...everything,
      instances: [],
      nodes: [],
      storages: [],
      guests: [],
      limited: true,
    });
    expect(filterInventory(everything, () => true)).toEqual({
      ...everything,
      limited: true,
    });
    expect(everything.limited).toBeUndefined();

    const seen: string[] = [];
    filterInventory(everything, resource => {
      seen.push(resource.kind);
      return true;
    });
    expect([...new Set(seen)]).toEqual([
      'instance',
      'node',
      'storage',
      'guest',
    ]);
    const storages = filterInventory(
      everything,
      resource => resource.kind === 'storage' && resource.storage === 'local',
    );
    expect(storages.guests).toEqual([]);
    expect(storages.storages.map(storage => storage.storage)).toEqual(
      everything.storages
        .filter(storage => storage.storage === 'local')
        .map(storage => storage.storage),
    );
    expect(storages.storages.length).toBeGreaterThan(0);

    expect(defaultPermissionRuleset.getRuleByName('HAS_TAG').name).toBe(
      'HAS_TAG',
    );
    expect(() => defaultPermissionRuleset.getRuleByName('IS_OWNER')).toThrow(
      'There is no Proxmox permission rule "IS_OWNER"',
    );
  });
});

describe('proxmoxPlugin permission integration', () => {
  it('applies conditions to resource references for the permission framework', async () => {
    const { server } = await startTestBackend({
      features: [
        proxmoxPlugin,
        catalogServiceMock.factory({ entities: [] }),
        mockServices.rootConfig.factory({
          data: { connections: [HOMELAB] },
        }),
      ],
    });

    const item = (id: string, resourceRef: string, instances: string[]) => ({
      id,
      resourceRef,
      resourceType: 'proxmox-resource',
      conditions: proxmoxConditions.isInstance({ instances }),
    });
    const response = await request(server)
      .post('/api/proxmox/.well-known/backstage/permissions/apply-conditions')
      // The permission backend asks, as a service.
      .set('Authorization', mockCredentials.service.header())
      .send({
        items: [
          item('own', `instance:${HOME}`, [HOME]),
          item('node', `node:${HOME}/pve1`, [HOME]),
          item('other', `instance:${HOME}`, ['office.example.com:8006']),
          item('unknown', 'instance:office.example.com:8006', [
            'office.example.com:8006',
          ]),
          item('malformed', 'guest:nowhere', [HOME]),
        ],
      });
    expect(response.status).toBe(200);
    expect(
      Object.fromEntries(
        response.body.items.map((entry: { id: string; result: string }) => [
          entry.id,
          entry.result,
        ]),
      ),
    ).toEqual({
      own: 'ALLOW',
      node: 'ALLOW',
      other: 'DENY',
      unknown: 'DENY',
      malformed: 'DENY',
    });
  });
});
