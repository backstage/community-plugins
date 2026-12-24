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
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import {
  AuthorizeResult,
  PermissionCondition,
  PermissionCriteria,
} from '@backstage/plugin-permission-common';
import { JsonObject } from '@backstage/types';
import { proxmoxConditions } from '@backstage-community/plugin-proxmox-node';
import {
  createInventory,
  HOMELAB,
  homelabProxmox,
  OFFICE,
  officeProxmox,
} from '../service/__testUtils__/inventory';
import { registerProxmoxInventoryActions } from './inventory';

function setup(options?: {
  /** Whether everything is denied, or the permissions that are. */
  denied?: boolean | string[];
  conditions?: PermissionCriteria<PermissionCondition>;
  office?: ReturnType<typeof officeProxmox>;
}) {
  const connections = [HOMELAB, OFFICE];
  const services = createInventory({
    connections,
    proxmox: {
      Homelab: homelabProxmox(),
      Office: options?.office ?? officeProxmox(),
    },
  });
  const registry = actionsRegistryServiceMock();
  registerProxmoxInventoryActions(registry, {
    permissions: mockServices.permissions.mock({
      authorizeConditional: async asked =>
        asked.map(({ permission: { name } }) => {
          if (options?.conditions) {
            return {
              result: AuthorizeResult.CONDITIONAL,
              pluginId: 'proxmox',
              resourceType: 'proxmox-resource',
              conditions: options.conditions,
            } as const;
          }
          const denied = Array.isArray(options?.denied)
            ? options.denied.includes(name)
            : options?.denied;
          return {
            result: denied ? AuthorizeResult.DENY : AuthorizeResult.ALLOW,
          } as const;
        }),
    }),
    inventory: services.inventory,
    reports: services.reports,
    health: services.health,
    capacity: services.capacity,
    maintenance: services.maintenance,
    instances: [
      { title: 'Homelab', host: 'pve.example.com:8006' },
      { title: 'Office', host: 'office.example.com:8006' },
    ],
  });
  const invoke = async (name: string, input: JsonObject = {}) =>
    (await registry.invoke({ id: `test:${name}`, input })).output as any;
  return { invoke, requests: services.requests };
}

const ids = (output: { guests: Array<{ instance: string; vmid: number }> }) =>
  output.guests.map(guest => `${guest.instance.split('.')[0]}/${guest.vmid}`);

describe('the actions that read the inventory', () => {
  it('lists the guests of every instance, narrowed by the filters', async () => {
    const { invoke } = setup();

    const all = await invoke('list-guests');
    expect(all).toMatchObject({
      connectionTitle: 'Homelab, Office',
      limited: false,
      total: 3,
      warnings: [],
    });
    expect(ids(all)).toEqual(['pve/100', 'pve/201', 'office/100']);
    expect(all.guests[0]).toEqual({
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      type: 'vm',
      vmid: 100,
      name: 'web-01',
      node: 'pve1',
      status: 'running',
      tags: ['web', 'prod'],
      cpus: expect.any(Number),
      memory: expect.any(Number),
      entityRefs: [],
    });

    expect(ids(await invoke('list-guests', { status: 'stopped' }))).toEqual([
      'pve/201',
    ]);
    expect(
      ids(await invoke('list-guests', { tag: 'PROD', guestType: 'container' })),
    ).toEqual(['office/100']);
    expect(ids(await invoke('list-guests', { node: 'pve1' }))).toEqual([
      'pve/100',
    ]);
    expect(ids(await invoke('list-guests', { name: 'DN' }))).toEqual([
      'pve/201',
    ]);
    expect(ids(await invoke('list-guests', { name: '100' }))).toEqual([
      'pve/100',
      'office/100',
    ]);
    expect(ids(await invoke('list-guests', { pool: 'nowhere' }))).toEqual([]);
    expect(
      ids(await invoke('list-guests', { includeTemplates: true })),
    ).toContain('pve/900');

    // The limit cuts the list, and the total says what was cut.
    const first = await invoke('list-guests', { limit: 1 });
    expect(ids(first)).toEqual(['pve/100']);
    expect(first.total).toBe(3);

    const office = await invoke('list-guests', {
      connection: 'office.example.com:8006',
    });
    expect(office.connectionTitle).toBe('Office');
    expect(ids(office)).toEqual(['office/100']);
  });

  it('answers about what the permission of the caller covers, and about nothing without it', async () => {
    const denied = setup({ denied: true });
    for (const action of [
      'list-guests',
      'get-report',
      'get-health',
      'get-capacity',
      'get-maintenance',
    ]) {
      await expect(denied.invoke(action)).rejects.toThrow(
        'requires the "proxmox.inventory.read" permission',
      );
    }
    expect(denied.requests()).toEqual([]);

    // Each of the others needs a permission of its own on top, and the
    // guests are still listed without any of those.
    const OWN = {
      'get-report': 'proxmox.report.read',
      'get-health': 'proxmox.health.read',
      'get-capacity': 'proxmox.capacity.read',
      'get-maintenance': 'proxmox.maintenance.read',
    };
    const inventoryOnly = setup({ denied: Object.values(OWN) });
    for (const [action, permission] of Object.entries(OWN)) {
      await expect(inventoryOnly.invoke(action)).rejects.toThrow(
        `requires the "${permission}" permission`,
      );
    }
    expect(inventoryOnly.requests()).toEqual([]);
    expect(ids(await inventoryOnly.invoke('list-guests'))).toContain('pve/100');

    const prod = setup({
      conditions: proxmoxConditions.hasTag({ tags: ['prod'] }),
    });
    const guests = await prod.invoke('list-guests');
    expect(guests.limited).toBe(true);
    expect(ids(guests)).toEqual(['pve/100', 'office/100']);
    const report = await prod.invoke('get-report');
    expect(report.limited).toBe(true);
    expect(
      report.findings.map((finding: any) => finding.guest?.vmid).sort(),
    ).toEqual(expect.not.arrayContaining([201, 900]));
    // Health is about an instance as a whole, which a tag does not cover.
    expect(await prod.invoke('get-health')).toMatchObject({
      limited: true,
      instances: [],
    });

    const office = setup({
      conditions: proxmoxConditions.isInstance({
        instances: ['office.example.com:8006'],
      }),
    });
    expect(
      (await office.invoke('get-health')).instances.map(
        (instance: any) => instance.connectionTitle,
      ),
    ).toEqual(['Office']);

    await expect(
      setup().invoke('list-guests', { connection: 'Cellar' }),
    ).rejects.toThrow(
      'There is no Proxmox connection "Cellar". Configured are: "Homelab" (pve.example.com:8006), "Office" (office.example.com:8006)',
    );
  });

  it('reports the findings, all or of some kinds, with counts of every kind', async () => {
    const { invoke } = setup();

    const all = await invoke('get-report');
    expect(all).toMatchObject({
      connectionTitle: 'Homelab, Office',
      limited: false,
      generatedAt: '2026-12-19T10:00:00.000Z',
    });
    expect(all.findings.length).toBeGreaterThan(0);
    expect(
      Object.values(all.counts as Record<string, number>).reduce(
        (sum, count) => sum + count,
        0,
      ),
    ).toBe(all.findings.length);
    expect(all.findings[0]).toMatchObject({
      kind: expect.any(String),
      message: expect.any(String),
    });

    const some = await invoke('get-report', { kinds: ['no-entity'] });
    expect(some.findings.length).toBe(all.counts['no-entity']);
    expect(some.findings.length).toBeGreaterThan(0);
    expect(new Set(some.findings.map((f: any) => f.kind))).toEqual(
      new Set(['no-entity']),
    );
    expect(some.counts).toEqual(all.counts);

    const office = await invoke('get-report', { connection: 'Office' });
    expect(new Set(office.findings.map((f: any) => f.connectionTitle))).toEqual(
      new Set(['Office']),
    );
  });

  it('says how every instance is doing, also when one cannot be read', async () => {
    const { invoke } = setup();
    const health = await invoke('get-health');
    expect(health).toMatchObject({
      connectionTitle: 'Homelab, Office',
      limited: false,
      instances: [
        {
          connectionTitle: 'Homelab',
          instance: 'pve.example.com:8006',
          level: 'critical',
          nodes: expect.arrayContaining([
            expect.objectContaining({ node: 'pve2', status: 'offline' }),
          ]),
        },
        { connectionTitle: 'Office', level: 'ok' },
      ],
    });

    const broken = setup({
      office: officeProxmox().on('GET', '/cluster/resources', {
        status: 500,
        raw: 'boom',
      }),
    });
    const partly = await broken.invoke('get-health');
    expect(partly.instances[0].level).toBe('critical');
    expect(partly.instances[1]).toEqual({
      connectionTitle: 'Office',
      instance: 'office.example.com:8006',
      error: expect.stringContaining('boom'),
    });
    // The list still has the guests of the instance that answers.
    const guests = await broken.invoke('list-guests');
    expect(ids(guests)).toEqual(['pve/100', 'pve/201']);
    expect(guests.warnings).toEqual([
      expect.stringMatching(/^Proxmox instance "Office" could not be read: /),
    ]);
  });

  it('says how much room there is and what is pending, per connection and permission', async () => {
    const { invoke } = setup();

    const capacity = await invoke('get-capacity');
    expect(capacity).toMatchObject({
      connectionTitle: 'Homelab, Office',
      limited: false,
      generatedAt: '2026-12-19T10:00:00.000Z',
    });
    expect(capacity.instances.map((i: any) => i.connectionTitle)).toEqual([
      'Homelab',
      'Office',
    ]);
    expect(capacity.nodes.map((n: any) => n.node).sort()).toEqual([
      'office1',
      'pve1',
      'pve2',
    ]);
    expect(capacity.nodes.find((n: any) => n.node === 'pve1')).toMatchObject({
      status: 'online',
      guests: expect.any(Number),
      configuredCpus: expect.any(Number),
      configuredMemory: expect.any(Number),
    });
    expect(capacity.storages.length).toBeGreaterThan(0);

    const office = await invoke('get-capacity', { connection: 'Office' });
    expect(office.connectionTitle).toBe('Office');
    expect(office.instances.map((i: any) => i.connectionTitle)).toEqual([
      'Office',
    ]);
    expect(office.nodes.map((n: any) => n.node)).toEqual(['office1']);
    expect(
      office.storages.every(
        (s: any) => s.instance === 'office.example.com:8006',
      ),
    ).toBe(true);

    const maintenance = await invoke('get-maintenance');
    expect(maintenance.nodes.map((n: any) => n.node).sort()).toEqual([
      'office1',
      'pve1',
      'pve2',
    ]);
    expect(maintenance.nodes.find((n: any) => n.node === 'pve1')).toMatchObject(
      {
        connectionTitle: 'Homelab',
        status: 'online',
        guests: expect.any(Number),
        runningGuests: expect.any(Number),
      },
    );
    expect(
      (await invoke('get-maintenance', { connection: 'Homelab' })).nodes.map(
        (n: any) => n.node,
      ),
    ).toEqual(['pve1', 'pve2']);

    const limited = setup({
      conditions: proxmoxConditions.isInstance({
        instances: ['office.example.com:8006'],
      }),
    });
    const part = await limited.invoke('get-maintenance');
    expect(part.limited).toBe(true);
    expect(part.nodes.map((n: any) => n.node)).toEqual(['office1']);
    expect(
      (await limited.invoke('get-capacity')).nodes.map((n: any) => n.node),
    ).toEqual(['office1']);
  });
});
