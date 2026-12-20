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
  mockErrorHandler,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { Entity } from '@backstage/catalog-model';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import {
  AuthorizeResult,
  PermissionCondition,
  PermissionCriteria,
} from '@backstage/plugin-permission-common';
import { proxmoxConditions } from '@backstage-community/plugin-proxmox-node';
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';
import express from 'express';
import request from 'supertest';
import { proxmoxPlugin } from '../plugin';
import {
  connection,
  createInventory,
  HOMELAB,
  homelabProxmox,
  OFFICE,
  officeProxmox,
  SECRET,
  shopProxmox,
} from './__testUtils__/inventory';
import { ProxmoxAudit } from './audit';
import { createRouter } from './router';

const entity = (
  kind: string,
  name: string,
  annotations?: Record<string, string>,
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind,
  metadata: { name, namespace: 'default', annotations },
  spec: { type: 'service', owner: 'me', lifecycle: 'production' },
});

const entities = [
  entity('Resource', 'pve.example.com-8006-100', {
    'proxmox.com/instance': 'pve.example.com:8006',
    'proxmox.com/node': 'pve1',
    'proxmox.com/vmid': '100',
  }),
  // Written by hand: nothing but the guest id.
  entity('Component', 'shop', { 'proxmox.com/vmid': '100' }),
  entity('Component', 'shop-pair', { 'proxmox.com/vmid': '101, 102' }),
  entity('Component', 'shop-web', { 'proxmox.com/vmid': '101' }),
  entity('Component', 'shop-tagged', { 'proxmox.com/tag': 'shop' }),
  entity('Resource', 'shop-node', { 'proxmox.com/node': 'pve1' }),
  entity('Resource', 'shop-instance', {
    'proxmox.com/instance': 'pve.example.com:8006',
  }),
  entity('Component', 'unrelated', { 'backstage.io/techdocs-ref': 'dir:.' }),
  entity('Component', 'elsewhere', {
    'proxmox.com/instance': 'other.example.com:8006',
    'proxmox.com/vmid': '100',
  }),
];

function proxmoxWithVm() {
  return FakeProxmox.create()
    .on('GET', '/cluster/resources', {
      data: [{ type: 'qemu', vmid: 100, name: 'web-01', node: 'pve1' }],
    })
    .on('GET', '/nodes/pve1/qemu/100/status/current', {
      data: { status: 'running', cpus: 2 },
    })
    .on('GET', '/nodes/pve1/qemu/100/config', { data: { cores: 2 } });
}

function setup(options?: {
  proxmox?: FakeProxmox;
  proxmoxByTitle?: Record<string, FakeProxmox>;
  connections?: Array<ReturnType<typeof connection>>;
  permission?: AuthorizeResult.ALLOW | AuthorizeResult.DENY;
  /** The permissions that are denied, when it is not all or none. */
  denied?: string[];
  /** The permissions that are decided with conditions, and the conditions. */
  conditions?: Record<string, PermissionCriteria<PermissionCondition>>;
  /** How long the inventory keeps what it read; nothing when left out. */
  cacheTtlMs?: number;
  /** Whether reads are recorded in the audit log, and how often. */
  audit?: { reads?: boolean; readsRepeatMs?: number; now?: () => number };
}) {
  const proxmox = options?.proxmox ?? proxmoxWithVm();
  const connections = options?.connections ?? [
    connection('Homelab', 'pve.example.com:8006'),
  ];
  const {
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
    requests,
  } = createInventory({
    connections,
    proxmox:
      options?.proxmoxByTitle ??
      Object.fromEntries(connections.map(c => [c.title, proxmox])),
    entities,
    cacheTtlMs: options?.cacheTtlMs,
  });
  const getEntityByRef = jest.spyOn(catalog, 'getEntityByRef');
  const permissions = mockServices.permissions.mock({
    authorizeConditional: jest.fn(async requests_ =>
      requests_.map(({ permission: { name } }) => {
        const conditions = options?.conditions?.[name];
        if (conditions) {
          return {
            result: AuthorizeResult.CONDITIONAL,
            pluginId: 'proxmox',
            resourceType: 'proxmox-resource',
            conditions,
          } as const;
        }
        return {
          result: options?.denied?.includes(name)
            ? AuthorizeResult.DENY
            : options?.permission ?? AuthorizeResult.ALLOW,
        } as const;
      }),
    ),
  });
  const auditEvent = { success: jest.fn(), fail: jest.fn() };
  const auditor = mockServices.auditor.mock({
    createEvent: jest.fn(async () => auditEvent),
  });

  const app = express();
  app.use(
    createRouter({
      // Requests without an Authorization header are unauthenticated.
      httpAuth: mockServices.httpAuth({
        defaultCredentials: mockCredentials.none(),
      }),
      permissions,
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
      auditor,
      audit: options?.audit
        ? new ProxmoxAudit({ auditor, ...options.audit })
        : undefined,
      resources,
    }),
  );
  app.use(mockErrorHandler());

  const asUser = (path: string) =>
    request(app).get(path).set('Authorization', mockCredentials.user.header());
  const get = (path: string) => asUser(`/entities/${path}/details`);

  const post = (path: string, body?: object) =>
    request(app)
      .post(path)
      .set('Authorization', mockCredentials.user.header())
      .send(body);

  return {
    app,
    get,
    asUser,
    post,
    proxmox,
    getEntityByRef,
    permissions,
    requests,
    auditor,
    auditEvent,
  };
}

describe('createRouter', () => {
  it('returns the same details for an ingested and a hand-annotated entity', async () => {
    const { get, getEntityByRef } = setup();

    const ingested = await get('resource/default/pve.example.com-8006-100');
    expect(ingested.status).toBe(200);
    expect(ingested.body).toMatchObject({
      type: 'vm',
      vmid: 100,
      name: 'web-01',
      node: 'pve1',
      status: 'running',
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      webUrl: 'https://pve.example.com:8006/#v1:0:=qemu%2F100',
      config: { cores: 2 },
    });

    const annotated = await get('component/default/shop');
    expect(annotated.status).toBe(200);
    expect(annotated.body).toEqual(ingested.body);

    // The entity is loaded with the caller's own credentials.
    expect(getEntityByRef).toHaveBeenLastCalledWith('component:default/shop', {
      credentials: mockCredentials.user(),
    });
  });

  it('rejects callers that are not users, before anything is read', async () => {
    const { app, proxmox, getEntityByRef } = setup();

    const anonymous = await request(app).get(
      '/entities/component/default/shop/details',
    );
    expect(anonymous.status).toBe(401);

    const service = await request(app)
      .get('/entities/component/default/shop/details')
      .set('Authorization', mockCredentials.service.header());
    expect(service.status).toBe(403);

    expect(getEntityByRef).not.toHaveBeenCalled();
    expect(proxmox.requests).toHaveLength(0);
  });

  it('answers with not found, and asks Proxmox nothing, when there is nothing to show', async () => {
    const { get, proxmox } = setup();

    // Not in the catalog, or not visible to the caller: the same answer.
    const missing = await get('component/default/does-not-exist');
    expect(missing.status).toBe(404);
    expect(missing.body.error.message).toMatch(
      /No entity "component:default\/does-not-exist"/,
    );

    const unrelated = await get('component/default/unrelated');
    expect(unrelated.status).toBe(404);
    expect(unrelated.body.error.message).toMatch(/no Proxmox annotations/);

    const elsewhere = await get('component/default/elsewhere');
    expect(elsewhere.status).toBe(404);
    expect(elsewhere.body.error.message).toMatch(/other\.example\.com:8006/);

    expect(proxmox.requests).toHaveLength(0);
  });

  it('asks for the instance annotation when several connections are configured', async () => {
    const { get } = setup({
      connections: [
        connection('Homelab', 'pve.example.com:8006'),
        connection('Office', 'office.example.com:8006'),
      ],
    });

    const ambiguous = await get('component/default/shop');
    expect(ambiguous.status).toBe(400);
    expect(ambiguous.body.error.message).toMatch(
      /"Homelab", "Office".*"proxmox.com\/instance"/,
    );

    const explicit = await get('resource/default/pve.example.com-8006-100');
    expect(explicit.status).toBe(200);
  });

  it('reports a Proxmox failure without leaking the secret', async () => {
    const { get } = setup({
      proxmox: FakeProxmox.create().on('GET', '/cluster/resources', {
        status: 401,
        raw: `invalid token value ${SECRET}`,
      }),
    });

    const response = await get('component/default/shop');
    expect(response.status).toBe(401);
    expect(response.body.error.message).toContain('"Homelab"');
    expect(JSON.stringify(response.body)).not.toContain(SECRET);
  });
});

describe('createRouter inventory', () => {
  const INVENTORY_ROUTES = [
    '/inventory',
    '/inventory/pools',
    '/inventory/os-templates',
    '/inventory/instances/pve.example.com:8006',
    '/inventory/instances/pve.example.com:8006/nodes/pve1',
    '/inventory/instances/pve.example.com:8006/guests/100',
  ];
  const twoInstances = () => ({
    connections: [HOMELAB, OFFICE],
    proxmoxByTitle: { Homelab: homelabProxmox(), Office: officeProxmox() },
  });

  it('serves the report about what the user may see of the inventory', async () => {
    const INVENTORY = proxmoxInventoryReadPermission.name;
    const allowed = setup(twoInstances());
    const report = await allowed.asUser('/reports');
    expect(report.status).toBe(200);
    expect(report.body.limited).toBeUndefined();
    expect(report.body.generatedAt).toEqual(expect.any(String));
    const kindsOf = (body: { findings: Array<{ kind: string }> }) => [
      ...new Set(body.findings.map(finding => finding.kind)),
    ];
    // The stopped container holds 8 GiB and is in no backup job; several
    // entities name guests that do not exist.
    expect(kindsOf(report.body)).toEqual([
      'no-entity',
      'missing-target',
      'stopped-with-disk',
      'no-backup-job',
    ]);
    expect(
      report.body.findings.filter(
        (finding: { kind: string }) => finding.kind === 'stopped-with-disk',
      ),
    ).toEqual([
      expect.objectContaining({
        instance: 'pve.example.com:8006',
        guest: expect.objectContaining({ vmid: 201, type: 'container' }),
        diskSize: 8 * 1024 ** 3,
      }),
    ]);

    const denied = setup({ ...twoInstances(), denied: [INVENTORY] });
    expect((await denied.asUser('/reports')).status).toBe(403);
    expect(denied.requests()).toEqual([]);

    // Guests tagged prod only: none of them has a finding but 'no entity'.
    const tagged = setup({
      ...twoInstances(),
      conditions: { [INVENTORY]: proxmoxConditions.hasTag({ tags: ['prod'] }) },
    });
    const limited = await tagged.asUser('/reports');
    expect(limited.status).toBe(200);
    expect(limited.body.limited).toBe(true);
    expect(
      limited.body.findings.map(
        (finding: { kind: string; guest?: { vmid: number } }) => [
          finding.kind,
          finding.guest?.vmid,
        ],
      ),
    ).toEqual([['no-entity', 100]]);
  });

  it('serves what is pending on the nodes the user may see', async () => {
    const INVENTORY = proxmoxInventoryReadPermission.name;
    const allowed = setup(twoInstances());
    const maintenance = await allowed.asUser('/maintenance');
    expect(maintenance.status).toBe(200);
    expect(maintenance.body.limited).toBeUndefined();
    expect(maintenance.body.generatedAt).toEqual(expect.any(String));
    expect(
      maintenance.body.nodes.map((node: { node: string }) => node.node),
    ).toEqual(['pve1', 'pve2', 'office1']);
    expect(maintenance.body.nodes[0]).toEqual(
      expect.objectContaining({
        connectionTitle: 'Homelab',
        guests: expect.any(Number),
        runningGuests: expect.any(Number),
      }),
    );

    const denied = setup({ ...twoInstances(), denied: [INVENTORY] });
    expect((await denied.asUser('/maintenance')).status).toBe(403);
    expect(denied.requests()).toEqual([]);

    const one = setup({
      ...twoInstances(),
      conditions: {
        [INVENTORY]: proxmoxConditions.isInstance({
          instances: ['office.example.com:8006'],
        }),
      },
    });
    const limited = await one.asUser('/maintenance');
    expect(limited.status).toBe(200);
    expect(limited.body.limited).toBe(true);
    expect(
      limited.body.nodes.map((node: { node: string }) => node.node),
    ).toEqual(['office1']);
  });

  it('serves the capacity of what the user may see of the inventory', async () => {
    const INVENTORY = proxmoxInventoryReadPermission.name;
    const allowed = setup(twoInstances());
    const capacity = await allowed.asUser('/capacity');
    expect(capacity.status).toBe(200);
    expect(capacity.body.limited).toBeUndefined();
    expect(capacity.body.generatedAt).toEqual(expect.any(String));
    expect(
      capacity.body.instances.map(
        (instance: { connectionTitle: string }) => instance.connectionTitle,
      ),
    ).toEqual(['Homelab', 'Office']);
    expect(capacity.body.nodes).toHaveLength(3);
    expect(capacity.body.nodes[0]).toEqual(
      expect.objectContaining({
        node: 'pve1',
        guests: expect.any(Number),
        assignedCpus: expect.any(Number),
        assignedMemory: expect.any(Number),
      }),
    );
    expect(
      capacity.body.storages.map((storage: { storage: string }) => [
        storage.storage,
      ]),
    ).toEqual([['local'], ['nfs']]);

    const denied = setup({ ...twoInstances(), denied: [INVENTORY] });
    expect((await denied.asUser('/capacity')).status).toBe(403);
    expect(denied.requests()).toEqual([]);

    // One instance only: the other, its nodes and its storages are left out.
    const one = setup({
      ...twoInstances(),
      conditions: {
        [INVENTORY]: proxmoxConditions.isInstance({
          instances: ['office.example.com:8006'],
        }),
      },
    });
    const limited = await one.asUser('/capacity');
    expect(limited.status).toBe(200);
    expect(limited.body.limited).toBe(true);
    expect(
      limited.body.nodes.map((node: { node: string }) => node.node),
    ).toEqual(['office1']);
    expect(limited.body.instances).toHaveLength(1);
    expect(limited.body.storages).toEqual([]);
  });

  it('serves the inventory and the details of any resource to an allowed user', async () => {
    const { asUser, permissions } = setup(twoInstances());

    const inventory = await asUser('/inventory');
    expect(inventory.status).toBe(200);
    expect(inventory.body.instances).toHaveLength(2);
    expect(inventory.body.nodes).toHaveLength(3);
    expect(inventory.body.guests).toHaveLength(4);
    expect(inventory.body.limited).toBeUndefined();
    expect(permissions.authorizeConditional).toHaveBeenLastCalledWith(
      [{ permission: proxmoxInventoryReadPermission }],
      { credentials: mockCredentials.user() },
    );

    // Guest 900 has no catalog entity; it can be inspected all the same.
    const guest = await asUser(
      `/inventory/instances/${encodeURIComponent(
        'pve.example.com:8006',
      )}/guests/100`,
    );
    expect(guest.status).toBe(200);
    expect(guest.body).toMatchObject({
      type: 'vm',
      vmid: 100,
      name: 'web-01',
      connectionTitle: 'Homelab',
      config: { cores: 4 },
      // The hand-annotated component names no instance, so with two
      // connections it is not matched.
      entityRefs: ['resource:default/pve.example.com-8006-100'],
    });

    const node = await asUser(
      '/inventory/instances/pve.example.com:8006/nodes/pve1',
    );
    expect(node.status).toBe(200);
    expect(node.body).toMatchObject({ type: 'node', node: 'pve1' });
    expect(node.body.guests).toHaveLength(2);

    const instance = await asUser(
      '/inventory/instances/office.example.com:8006',
    );
    expect(instance.status).toBe(200);
    expect(instance.body).toMatchObject({
      type: 'instance',
      connectionTitle: 'Office',
      version: '9.0.3',
      entityRefs: [],
    });
  });

  it('lists the pools and the container templates a form can offer, as far as the user may see them', async () => {
    const INVENTORY = proxmoxInventoryReadPermission.name;
    const DEBIAN = 'local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst';
    const ALPINE = 'local:vztmpl/alpine-3.20-default_20240908_amd64.tar.xz';
    const estate = () => ({
      connections: [HOMELAB, OFFICE],
      proxmoxByTitle: {
        Homelab: homelabProxmox()
          .on('GET', '/pools', {
            data: [
              { poolid: 'team-b' },
              { poolid: 'team-a', comment: 'The A team' },
            ],
          })
          .on('GET', '/nodes/pve1/storage/local/content', {
            data: [
              { volid: DEBIAN, size: 126 * 1024 ** 2, format: 'tzst' },
              { volid: ALPINE },
            ],
          }),
        Office: officeProxmox().on('GET', '/pools', {
          status: 595,
          raw: 'no route to host',
        }),
      },
    });

    const fakes = estate();
    const { Homelab, Office } = fakes.proxmoxByTitle;
    const allowed = setup({ ...fakes, cacheTtlMs: 10_000 });
    const pools = await allowed.asUser('/inventory/pools');
    expect(pools.status).toBe(200);
    expect(pools.body).toEqual({
      pools: [
        {
          connectionTitle: 'Homelab',
          instance: 'pve.example.com:8006',
          pool: 'team-a',
          comment: 'The A team',
        },
        {
          connectionTitle: 'Homelab',
          instance: 'pve.example.com:8006',
          pool: 'team-b',
        },
      ],
      // The other connection is named, and does not hide the first.
      unavailable: [
        {
          connectionTitle: 'Office',
          instance: 'office.example.com:8006',
          error: { name: expect.any(String), message: expect.any(String) },
        },
      ],
    });
    expect(JSON.stringify(pools.body)).not.toContain(SECRET);

    const templates = await allowed.asUser('/inventory/os-templates');
    expect(templates.status).toBe(200);
    expect(templates.body).toEqual({
      templates: [
        {
          connectionTitle: 'Homelab',
          instance: 'pve.example.com:8006',
          storage: 'local',
          nodes: ['pve1'],
          volid: ALPINE,
          name: 'alpine-3.20-default_20240908_amd64.tar.xz',
        },
        {
          connectionTitle: 'Homelab',
          instance: 'pve.example.com:8006',
          storage: 'local',
          nodes: ['pve1'],
          volid: DEBIAN,
          name: 'debian-12-standard_12.7-1_amd64.tar.zst',
          size: 126 * 1024 ** 2,
        },
      ],
      unavailable: [],
    });

    // Only the storage that holds templates is asked, and only for those;
    // nothing is written.
    expect(
      allowed
        .requests()
        .filter(({ path }) => path.endsWith('/content'))
        .map(({ path, query }) => `${path}?${query}`),
    ).toEqual(['/nodes/pve1/storage/local/content?content=vztmpl']);
    expect(allowed.requests().every(({ method }) => method === 'GET')).toBe(
      true,
    );

    // A second form field is answered from what was read; a failed read is
    // not kept.
    const before = allowed.requests().length;
    await allowed.asUser('/inventory/pools');
    await allowed.asUser('/inventory/os-templates');
    expect(Homelab.requestsFor('GET', '/pools')).toHaveLength(1);
    expect(Office.requestsFor('GET', '/pools')).toHaveLength(2);
    expect(
      allowed
        .requests()
        .slice(before)
        .map(({ path }) => path),
    ).toEqual(['/pools']);

    // With conditions: the pool itself, and the storage of a template.
    const team = setup({
      ...estate(),
      conditions: {
        [INVENTORY]: proxmoxConditions.isInPool({ pools: ['team-a'] }),
      },
    });
    const teamPools = await team.asUser('/inventory/pools');
    expect(teamPools.body).toEqual({
      limited: true,
      pools: [expect.objectContaining({ pool: 'team-a' })],
      unavailable: [],
    });
    expect((await team.asUser('/inventory/os-templates')).body).toEqual({
      limited: true,
      templates: [],
      unavailable: [],
    });

    const homelab = setup({
      ...estate(),
      conditions: {
        [INVENTORY]: proxmoxConditions.isInstance({
          instances: ['pve.example.com:8006'],
        }),
      },
    });
    const homelabTemplates = await homelab.asUser('/inventory/os-templates');
    expect(homelabTemplates.body.limited).toBe(true);
    expect(
      homelabTemplates.body.templates.map(
        (template: { volid: string }) => template.volid,
      ),
    ).toEqual([ALPINE, DEBIAN]);
    expect((await homelab.asUser('/inventory/pools')).body).toEqual({
      limited: true,
      pools: [
        expect.objectContaining({ pool: 'team-a' }),
        expect.objectContaining({ pool: 'team-b' }),
      ],
      unavailable: [],
    });

    // A storage that cannot be read is named; nothing is thrown.
    const broken = setup({
      connections: [HOMELAB],
      proxmoxByTitle: {
        Homelab: homelabProxmox().on(
          'GET',
          '/nodes/pve1/storage/local/content',
          { status: 500, raw: 'storage is not online' },
        ),
      },
    });
    const brokenTemplates = await broken.asUser('/inventory/os-templates');
    expect(brokenTemplates.status).toBe(200);
    expect(brokenTemplates.body).toEqual({
      templates: [],
      unavailable: [
        {
          connectionTitle: 'Homelab',
          instance: 'pve.example.com:8006',
          storage: 'local',
          error: { name: expect.any(String), message: expect.any(String) },
        },
      ],
    });
  });

  it('rejects a user without the inventory permission on every inventory route, but not on entity details', async () => {
    const { asUser, get, requests } = setup({
      ...twoInstances(),
      denied: [proxmoxInventoryReadPermission.name],
    });

    for (const route of INVENTORY_ROUTES) {
      const response = await asUser(route);
      expect(response.status).toBe(403);
      expect(response.body.error.message).toMatch(/proxmox\.inventory\.read/);
    }
    expect(requests()).toHaveLength(0);

    // Entity details have a permission of their own.
    const entityDetails = await get(
      'resource/default/pve.example.com-8006-100',
    );
    expect(entityDetails.status).toBe(200);
    expect(entityDetails.body).toMatchObject({ type: 'vm', vmid: 100 });
  });

  it('limits the inventory and its single resources to what a conditional decision covers', async () => {
    const INVENTORY = proxmoxInventoryReadPermission.name;
    const HOME = '/inventory/instances/pve.example.com:8006';
    const WORK = '/inventory/instances/office.example.com:8006';
    const guestsOf = (body: {
      guests: Array<{ instance: string; vmid: number }>;
    }) => body.guests.map(guest => `${guest.instance}/${guest.vmid}`).sort();

    // By tag: the two guests tagged "prod", and nothing they run on.
    const homelab = homelabProxmox();
    const tagged = setup({
      connections: [HOMELAB, OFFICE],
      proxmoxByTitle: { Homelab: homelab, Office: officeProxmox() },
      conditions: { [INVENTORY]: proxmoxConditions.hasTag({ tags: ['PROD'] }) },
    });
    const list = await tagged.asUser('/inventory');
    expect(list.status).toBe(200);
    expect(guestsOf(list.body)).toEqual([
      'office.example.com:8006/100',
      'pve.example.com:8006/100',
    ]);
    expect(list.body.limited).toBe(true);
    expect(list.body.instances).toEqual([]);
    expect(list.body.nodes).toEqual([]);
    expect(list.body.storages).toEqual([]);

    const allowed = await tagged.asUser(`${HOME}/guests/100`);
    expect(allowed.status).toBe(200);
    expect(allowed.body).toMatchObject({ type: 'vm', vmid: 100 });

    // Everything about another guest is refused, as is a guest that does
    // not exist, after nothing but a look at the guests of the instance.
    const asked = homelab.requests.length;
    for (const path of [
      `${HOME}/guests/201`,
      `${HOME}/guests/201/usage`,
      `${HOME}/guests/201/tasks`,
      `${HOME}/guests/201/guest-info`,
      `${HOME}/guests/201/protection`,
      `${HOME}/guests/999`,
    ]) {
      const response = await tagged.asUser(path);
      expect([path, response.status]).toEqual([path, 403]);
      expect(response.body.error.message).toMatch(
        /not allowed to view this part .* "proxmox\.inventory\.read" permission does not cover it/,
      );
    }
    expect(
      homelab.requests
        .slice(asked)
        .map(r => `${r.method} ${r.path}?${r.query}`),
    ).toEqual(Array(6).fill('GET /cluster/resources?type=vm'));

    // Instances and nodes have no tags; they are refused without a read,
    // and so is an instance that is not configured.
    const before = tagged.requests().length;
    for (const path of [
      HOME,
      `${HOME}/health`,
      `${HOME}/usage`,
      `${HOME}/nodes/pve1`,
      `${HOME}/nodes/pve1/usage`,
      `${HOME}/nodes/pve1/tasks`,
      '/inventory/instances/other.example.com:8006/guests/100',
    ]) {
      expect([path, (await tagged.asUser(path)).status]).toEqual([path, 403]);
    }
    expect(tagged.requests()).toHaveLength(before);
    // Input is still checked, and entities follow the catalog as before.
    expect((await tagged.asUser(`${HOME}/guests/abc`)).status).toBe(400);
    expect(
      (await tagged.get('resource/default/pve.example.com-8006-100')).status,
    ).toBe(200);

    // By instance: everything of the one, nothing of the other.
    const office = setup({
      ...twoInstances(),
      conditions: {
        [INVENTORY]: proxmoxConditions.isInstance({
          instances: ['office.example.com:8006'],
        }),
      },
    });
    const officeList = await office.asUser('/inventory');
    expect(officeList.body.instances).toEqual([
      expect.objectContaining({ instance: 'office.example.com:8006' }),
    ]);
    expect(officeList.body.nodes).toEqual([
      expect.objectContaining({ node: 'office1' }),
    ]);
    expect(guestsOf(officeList.body)).toEqual(['office.example.com:8006/100']);
    expect(
      officeList.body.storages.map((s: { instance: string }) => s.instance),
    ).not.toContain('pve.example.com:8006');
    expect((await office.asUser(WORK)).status).toBe(200);
    // Let through; the stand-in has no more to say about them.
    expect((await office.asUser(`${WORK}/nodes/office1`)).status).not.toBe(403);
    expect((await office.asUser(`${WORK}/guests/100`)).status).not.toBe(403);
    expect((await office.asUser(HOME)).status).toBe(403);
    expect((await office.asUser(`${HOME}/guests/100`)).status).toBe(403);

    // A pool, plus the instances and nodes around it.
    const pool = setup({
      proxmox: shopProxmox(),
      conditions: {
        [INVENTORY]: {
          anyOf: [
            proxmoxConditions.isInPool({ pools: ['pool-prod'] }),
            proxmoxConditions.isKind({ kinds: ['instance', 'node'] }),
          ],
        },
      },
    });
    const poolList = await pool.asUser('/inventory');
    expect(poolList.body.instances).toHaveLength(1);
    expect(guestsOf(poolList.body)).toEqual([
      'pve.example.com:8006/101',
      'pve.example.com:8006/102',
      'pve.example.com:8006/900',
    ]);
    expect(poolList.body.storages).toEqual([]);
    expect((await pool.asUser(`${HOME}/guests/101`)).status).not.toBe(403);
    expect((await pool.asUser(`${HOME}/guests/201`)).status).toBe(403);
    expect((await pool.asUser(`${HOME}/guests/300`)).status).toBe(403);
  });

  it('rejects callers that are not users before anything is checked or read', async () => {
    const { app, permissions, requests } = setup(twoInstances());

    for (const route of INVENTORY_ROUTES) {
      expect((await request(app).get(route)).status).toBe(401);
      expect(
        (
          await request(app)
            .get(route)
            .set('Authorization', mockCredentials.service.header())
        ).status,
      ).toBe(403);
    }
    expect(permissions.authorizeConditional).not.toHaveBeenCalled();
    expect(requests()).toHaveLength(0);
  });

  it('explains what could not be found, and reports a failing instance in place', async () => {
    const { asUser } = setup({
      connections: [HOMELAB, OFFICE],
      proxmoxByTitle: {
        Homelab: homelabProxmox(),
        Office: FakeProxmox.create().on('GET', '/cluster/resources', {
          status: 401,
          raw: `invalid token value ${SECRET}`,
        }),
      },
    });

    const unknownInstance = await asUser(
      '/inventory/instances/other.example.com:8006/guests/100',
    );
    expect(unknownInstance.status).toBe(404);
    expect(unknownInstance.body.error.message).toMatch(
      /other\.example\.com:8006/,
    );

    const unknownGuest = await asUser(
      '/inventory/instances/pve.example.com:8006/guests/555',
    );
    expect(unknownGuest.status).toBe(404);
    expect(unknownGuest.body.error.message).toMatch(/"Homelab".*555/);

    const unknownNode = await asUser(
      '/inventory/instances/pve.example.com:8006/nodes/nope',
    );
    expect(unknownNode.status).toBe(404);
    expect(unknownNode.body.error.message).toMatch(/"Homelab".*"nope"/);

    const invalidGuest = await asUser(
      '/inventory/instances/pve.example.com:8006/guests/abc',
    );
    expect(invalidGuest.status).toBe(400);

    const inventory = await asUser('/inventory');
    expect(inventory.status).toBe(200);
    expect(inventory.body.guests).toHaveLength(3);
    expect(inventory.body.instances[1]).toMatchObject({
      connectionTitle: 'Office',
      error: { name: 'AuthenticationError' },
    });
    expect(JSON.stringify(inventory.body)).not.toContain(SECRET);
  });
});

describe('createRouter guest groups', () => {
  const PAIR = '/entities/component/default/shop-pair';
  const TAGGED = '/entities/component/default/shop-tagged';

  it('serves a group and its members through the entity, without the inventory permission', async () => {
    const { asUser, requests } = setup({
      proxmox: shopProxmox(),
      denied: [proxmoxInventoryReadPermission.name],
    });

    const group = await asUser(`${PAIR}/details`);
    expect(group.status).toBe(200);
    expect(group.body).toMatchObject({
      type: 'guests',
      selector: { vmids: [101, 102] },
      guests: [{ vmid: 101 }, { vmid: 102 }],
      runningCount: 1,
      missing: [],
    });
    const tagged = await asUser(`${TAGGED}/details`);
    expect(
      tagged.body.guests.map((guest: { vmid: number }) => guest.vmid),
    ).toEqual([101, 102, 201]);

    const member = await asUser(`${PAIR}/guests/102/details`);
    expect(member.status).toBe(200);
    expect(member.body).toMatchObject({
      type: 'vm',
      vmid: 102,
      name: 'db-01',
      node: 'pve2',
      status: 'stopped',
      config: { cores: 2 },
    });

    const history = await asUser(`${TAGGED}/usage`);
    expect(history.body).toMatchObject({
      type: 'guests',
      points: [{ cpu: 0.5, cpus: 8 }, {}],
      missingGuests: [102],
    });
    const memberHistory = await asUser(`${TAGGED}/guests/101/usage`);
    expect(memberHistory.status).toBe(200);
    expect(memberHistory.body).toMatchObject({
      type: 'vm',
      points: [{ cpu: 0.25 }, { cpu: 0.5 }],
    });

    expect(requests().every(r => r.method === 'GET')).toBe(true);
  });

  it('answers for members only, and for nobody without credentials', async () => {
    const { asUser, app, requests } = setup({ proxmox: shopProxmox() });

    // Guest 300 exists and its details could be read, but it is no member.
    for (const path of [
      `${PAIR}/guests/300/details`,
      `${PAIR}/guests/300/usage`,
      `${PAIR}/guests/201/details`,
      `${TAGGED}/guests/300/details`,
      // The template has the tag, but selectors leave templates out.
      `${TAGGED}/guests/900/details`,
    ]) {
      const response = await asUser(path);
      expect(response.status).toBe(404);
      expect(response.body.error.message).toMatch(
        /does not refer to a group of guests that includes the id (300|201|900)/,
      );
    }
    // Membership was decided from the inventory alone.
    expect(new Set(requests().map(r => r.path))).toEqual(
      new Set(['/cluster/resources']),
    );

    const before = requests().length;
    // An entity for a single guest has no members, and no way to others.
    expect(
      (await asUser('/entities/component/default/shop/guests/100/details'))
        .status,
    ).toBe(404);
    expect(
      (await asUser('/entities/component/default/missing/guests/101/details'))
        .status,
    ).toBe(404);
    expect((await asUser(`${PAIR}/guests/abc/details`)).status).toBe(400);
    expect(
      (await asUser(`${PAIR}/guests/101/usage?timeframe=decade`)).status,
    ).toBe(400);
    expect((await request(app).get(`${PAIR}/guests/101/details`)).status).toBe(
      401,
    );
    expect((await request(app).get(`${PAIR}/guests/101/usage`)).status).toBe(
      401,
    );
    expect(requests()).toHaveLength(before);

    // A member over a longer timeframe.
    const day = await asUser(`${PAIR}/guests/101/usage?timeframe=day`);
    expect([day.status, day.body.timeframe]).toEqual([200, 'day']);
  });
});

describe('createRouter usage history', () => {
  const INSTANCE = '/inventory/instances/pve.example.com:8006';
  const INVENTORY_ROUTES = [
    `${INSTANCE}/usage`,
    `${INSTANCE}/nodes/pve1/usage`,
    `${INSTANCE}/guests/100/usage`,
  ];
  const homelab = () => ({ connections: [HOMELAB], proxmox: homelabProxmox() });

  it('serves the history by entity, without the inventory permission', async () => {
    const { get, asUser, app, requests } = setup({
      ...homelab(),
      denied: [proxmoxInventoryReadPermission.name],
    });

    const response = await asUser(
      '/entities/resource/default/pve.example.com-8006-100/usage',
    );
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      type: 'vm',
      timeframe: 'hour',
      points: [{ time: 1_800_000_000, cpu: 0.25 }, { cpu: 0.5 }],
    });
    // Every timeframe Proxmox records, passed on as it is.
    for (const timeframe of ['hour', 'day', 'week', 'month', 'year']) {
      const chosen = await asUser(
        `/entities/resource/default/pve.example.com-8006-100/usage?timeframe=${timeframe}`,
      );
      expect([chosen.status, chosen.body.timeframe]).toEqual([200, timeframe]);
      expect(
        requests()
          .filter(asked => asked.path.endsWith('/rrddata'))
          .at(-1)
          ?.query.get('timeframe'),
      ).toBe(timeframe);
    }

    const before = requests().length;
    expect(
      (await asUser('/entities/component/default/missing/usage')).status,
    ).toBe(404);
    expect(
      (
        await asUser(
          '/entities/resource/default/pve.example.com-8006-100/usage?timeframe=decade',
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app).get(
          '/entities/resource/default/pve.example.com-8006-100/usage',
        )
      ).status,
    ).toBe(401);
    expect(requests()).toHaveLength(before);
    // The details of the same entity are still served.
    expect(
      (await get('resource/default/pve.example.com-8006-100')).status,
    ).toBe(200);
  });

  it('serves the history by inventory address to users with the permission only', async () => {
    const allowed = setup(homelab());
    const [instance, node, guest] = await Promise.all(
      INVENTORY_ROUTES.map(route => allowed.asUser(route)),
    );
    expect(instance.body).toMatchObject({
      type: 'instance',
      missingNodes: ['pve2'],
    });
    expect(node.body).toMatchObject({ type: 'node' });
    expect(node.body.points).toHaveLength(2);
    expect(guest.body).toMatchObject({ type: 'vm' });

    expect((await allowed.asUser(`${INSTANCE}/guests/555/usage`)).status).toBe(
      404,
    );
    expect((await allowed.asUser(`${INSTANCE}/guests/abc/usage`)).status).toBe(
      400,
    );
    const invalid = await allowed.asUser(`${INSTANCE}/usage?timeframe=2h`);
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.message).toBe(
      'The timeframe of a usage history must be one of hour, day, week, month, year, but is "2h"',
    );
    // By address as well: an instance, a node and a guest over a week.
    for (const route of [
      `${INSTANCE}/usage`,
      `${INSTANCE}/nodes/pve1/usage`,
      `${INSTANCE}/guests/100/usage`,
    ]) {
      const week = await allowed.asUser(`${route}?timeframe=week`);
      expect([route, week.status, week.body.timeframe]).toEqual([
        route,
        200,
        'week',
      ]);
    }

    const denied = setup({ ...homelab(), permission: AuthorizeResult.DENY });
    for (const route of INVENTORY_ROUTES) {
      expect((await denied.asUser(route)).status).toBe(403);
      expect((await request(denied.app).get(route)).status).toBe(401);
    }
    expect(denied.requests()).toHaveLength(0);
  });
});

describe('proxmoxPlugin', () => {
  it('serves the details route and guards it with authentication', async () => {
    const { server } = await startTestBackend({
      features: [
        proxmoxPlugin,
        catalogServiceMock.factory({ entities }),
        mockServices.rootConfig.factory({ data: {} }),
      ],
    });

    const anonymous = await request(server)
      .get('/api/proxmox/entities/component/default/unrelated/details')
      .set('Authorization', mockCredentials.none.header());
    expect(anonymous.status).toBe(401);

    const unrelated = await request(server)
      .get('/api/proxmox/entities/component/default/unrelated/details')
      .set('Authorization', mockCredentials.user.header());
    expect(unrelated.status).toBe(404);
    expect(unrelated.body.error.message).toMatch(/no Proxmox annotations/);

    // The inventory is served, empty without connections, and its permission
    // is known to the permission framework.
    const inventory = await request(server)
      .get('/api/proxmox/inventory')
      .set('Authorization', mockCredentials.user.header());
    expect(inventory.status).toBe(200);
    expect(inventory.body).toEqual({
      instances: [],
      nodes: [],
      storages: [],
      guests: [],
    });

    const metadata = await request(server).get(
      '/api/proxmox/.well-known/backstage/permissions/metadata',
    );
    expect(metadata.status).toBe(200);
    expect(metadata.body.permissions).toContainEqual(
      expect.objectContaining({ name: 'proxmox.inventory.read' }),
    );

    // All are resource permissions, and the rules are listed for policies.
    expect(
      metadata.body.permissions.map(
        (permission: { name: string; resourceType?: string }) => [
          permission.name,
          permission.resourceType,
        ],
      ),
    ).toEqual([
      ['proxmox.inventory.read', 'proxmox-resource'],
      // What is read through a catalog entity.
      ['proxmox.entity.read', 'proxmox-resource'],
      // What is read on top of reaching a resource either way.
      ['proxmox.usage.read', 'proxmox-resource'],
      ['proxmox.guest.info.read', 'proxmox-resource'],
      ['proxmox.guest.protection.read', 'proxmox-resource'],
      ['proxmox.health.read', 'proxmox-resource'],
      ['proxmox.task.read', 'proxmox-resource'],
      ['proxmox.report.read', 'proxmox-resource'],
      ['proxmox.capacity.read', 'proxmox-resource'],
      ['proxmox.maintenance.read', 'proxmox-resource'],
      ['proxmox.guest.power', 'proxmox-resource'],
      // What the actions that change Proxmox require.
      ['proxmox.guest.create', 'proxmox-resource'],
      ['proxmox.guest.update', 'proxmox-resource'],
      ['proxmox.guest.delete', 'proxmox-resource'],
      ['proxmox.guest.migrate', 'proxmox-resource'],
      ['proxmox.pool.manage', 'proxmox-resource'],
    ]);
    expect(
      metadata.body.rules.map(
        (rule: { name: string; resourceType: string }) => rule.name,
      ),
    ).toEqual(['IS_INSTANCE', 'IS_IN_POOL', 'HAS_TAG', 'IS_KIND']);
    expect(metadata.body.rules[0]).toMatchObject({
      resourceType: 'proxmox-resource',
      paramsSchema: {
        type: 'object',
        required: ['instances'],
        properties: { instances: { type: 'array', minItems: 1 } },
      },
    });

    // Without any connection, the answer says so.
    const shop = await request(server)
      .get('/api/proxmox/entities/component/default/shop/details')
      .set('Authorization', mockCredentials.user.header());
    expect(shop.status).toBe(404);
    expect(shop.body.error.message).toMatch(
      /No Proxmox connection is configured/,
    );
  });
});

describe('createRouter power', () => {
  const TASK = 'UPID:pve1:0000A1B2:00C0FFEE:67000000:qmstart:101:root@pam:';
  const SINGLE = '/entities/component/default/shop-web/power';
  const MEMBER = '/entities/component/default/shop-pair/guests/102/power';
  const ADDRESS = '/instances/pve.example.com:8006/guests/101/power';
  const POWER = 'proxmox.guest.power';
  const INVENTORY = proxmoxInventoryReadPermission.name;

  const powered = () =>
    shopProxmox()
      .on('POST', '/nodes/pve1/qemu/101/status/start', { data: TASK })
      .on('POST', '/nodes/pve1/qemu/101/status/shutdown', { data: TASK })
      .on('POST', '/nodes/pve2/qemu/102/status/reboot', { data: null })
      .on('GET', `/nodes/pve1/tasks/${encodeURIComponent(TASK)}/status`, {
        data: { status: 'stopped', exitstatus: 'OK' },
      });
  const posts = (requests: () => Array<{ method: string; path: string }>) =>
    requests()
      .filter(r => r.method === 'POST')
      .map(r => r.path);

  it('answers the lists from what it read a moment ago, unless asked for a fresh read or something was changed', async () => {
    const { asUser, post, requests } = setup({
      proxmox: powered(),
      cacheTtlMs: 60_000,
    });
    const reads = () =>
      requests().filter(r => r.path === '/cluster/resources').length;

    expect((await asUser('/inventory')).body.guests).toHaveLength(5);
    expect(reads()).toBe(1);
    // The report and the views are made from the same read.
    expect((await asUser('/inventory')).status).toBe(200);
    expect((await asUser('/capacity')).status).toBe(200);
    expect((await asUser('/maintenance')).status).toBe(200);
    expect(reads()).toBe(1);

    // The refresh button of the page.
    expect((await asUser('/inventory?fresh=true')).status).toBe(200);
    expect(reads()).toBe(2);
    expect((await asUser('/inventory?fresh=no')).status).toBe(200);
    expect(reads()).toBe(2);

    // What was just done is to show at once.
    expect((await post(ADDRESS, { action: 'start' })).status).toBe(200);
    const before = reads();
    expect((await asUser('/inventory')).status).toBe(200);
    expect(reads()).toBe(before + 1);
  });

  it('changes the power state by entity, by group member and by address, and audits it', async () => {
    const { post, requests, auditor, auditEvent, permissions } = setup({
      proxmox: powered(),
    });

    const single = await post(SINGLE, { action: 'start' });
    expect(single.status).toBe(200);
    expect(single.body).toEqual({
      action: 'start',
      type: 'vm',
      vmid: 101,
      name: 'web-01',
      node: 'pve1',
      taskId: TASK,
      finished: true,
    });
    expect(permissions.authorizeConditional).toHaveBeenCalledWith(
      [{ permission: expect.objectContaining({ name: POWER }) }],
      { credentials: mockCredentials.user() },
    );
    expect(auditor.createEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        eventId: 'guest-power',
        severityLevel: 'medium',
        meta: { action: 'start', entityRef: 'component:default/shop-web' },
      }),
    );
    expect(auditEvent.success).toHaveBeenLastCalledWith({
      meta: { vmid: 101, node: 'pve1', taskId: TASK },
    });

    const member = await post(MEMBER, { action: 'reboot' });
    expect(member.status).toBe(200);
    expect(member.body).toMatchObject({
      vmid: 102,
      node: 'pve2',
      finished: true,
    });
    expect(auditor.createEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        meta: {
          action: 'reboot',
          entityRef: 'component:default/shop-pair',
          vmid: '102',
        },
      }),
    );

    const address = await post(ADDRESS, { action: 'shutdown' });
    expect(address.status).toBe(200);
    expect(address.body).toMatchObject({ action: 'shutdown', vmid: 101 });
    expect(auditor.createEvent).toHaveBeenLastCalledWith(
      expect.objectContaining({
        meta: {
          action: 'shutdown',
          instance: 'pve.example.com:8006',
          vmid: '101',
        },
      }),
    );

    expect(posts(requests)).toEqual([
      '/nodes/pve1/qemu/101/status/start',
      '/nodes/pve2/qemu/102/status/reboot',
      '/nodes/pve1/qemu/101/status/shutdown',
    ]);
    expect(auditEvent.success).toHaveBeenCalledTimes(3);
    expect(auditEvent.fail).not.toHaveBeenCalled();
  });

  it('needs the power permission on top of what reading the guest needs', async () => {
    // Denied: nothing is sent to Proxmox at all, and reading still works.
    const denied = setup({ proxmox: powered(), denied: [POWER] });
    for (const path of [SINGLE, MEMBER, ADDRESS]) {
      const response = await denied.post(path, { action: 'start' });
      expect(response.status).toBe(403);
      expect(response.body.error.message).toContain(POWER);
    }
    expect(denied.requests()).toHaveLength(0);
    expect(denied.auditEvent.fail).toHaveBeenCalledTimes(3);
    expect(denied.auditEvent.fail).toHaveBeenLastCalledWith({
      error: expect.objectContaining({ name: 'NotAllowedError' }),
    });
    expect(
      (await denied.asUser('/entities/component/default/shop-pair/details'))
        .status,
    ).toBe(200);

    // Allowed to power, but not to see the inventory: by entity only.
    const noInventory = setup({ proxmox: powered(), denied: [INVENTORY] });
    const byAddress = await noInventory.post(ADDRESS, { action: 'start' });
    expect(byAddress.status).toBe(403);
    expect(byAddress.body.error.message).toContain(INVENTORY);
    expect(noInventory.requests()).toHaveLength(0);
    expect((await noInventory.post(SINGLE, { action: 'start' })).status).toBe(
      200,
    );

    // Allowed to power, but the entity or the guest is not theirs to see.
    const { post, requests, app, auditor } = setup({ proxmox: powered() });
    for (const [path, status] of [
      ['/entities/component/default/missing/power', 404],
      ['/entities/component/default/shop-pair/guests/300/power', 404],
      // A group as a whole, and an entity for something else, have no power.
      ['/entities/component/default/shop-pair/power', 400],
      ['/entities/component/default/shop-web/guests/101/power', 404],
      ['/instances/pve.example.com:8006/guests/abc/power', 400],
    ] as const) {
      expect((await post(path, { action: 'start' })).status).toBe(status);
    }
    expect(posts(requests)).toEqual([]);

    // Invalid input is refused before anything is read.
    const before = requests().length;
    for (const body of [{ action: 'suspend' }, {}, undefined]) {
      const response = await post(MEMBER, body);
      expect(response.status).toBe(400);
      expect(response.body.error.message).toContain(
        'must be one of "start", "shutdown", "reboot", "stop"',
      );
    }
    expect(requests()).toHaveLength(before);

    // Without credentials nothing happens, and nothing is audited.
    const audited = (auditor.createEvent as jest.Mock).mock.calls.length;
    for (const path of [SINGLE, MEMBER, ADDRESS]) {
      expect(
        (await request(app).post(path).send({ action: 'start' })).status,
      ).toBe(401);
    }
    expect(auditor.createEvent).toHaveBeenCalledTimes(audited);
    expect(requests()).toHaveLength(before);
  });

  it('limits power changes to the guests a conditional decision covers', async () => {
    const other = '/instances/pve.example.com:8006/guests/102/power';
    const { post, requests, auditEvent, asUser } = setup({
      proxmox: powered(),
      conditions: { [POWER]: proxmoxConditions.hasTag({ tags: ['web'] }) },
    });

    // 101 is tagged "web": by entity and by address.
    expect((await post(SINGLE, { action: 'start' })).status).toBe(200);
    expect((await post(ADDRESS, { action: 'shutdown' })).status).toBe(200);

    // 102 is not, however it is addressed; neither is a guest that is not
    // there, which by address is not told apart.
    for (const path of [
      MEMBER,
      other,
      '/instances/pve.example.com:8006/guests/999/power',
    ]) {
      const response = await post(path, { action: 'reboot' });
      expect([path, response.status]).toEqual([path, 403]);
      expect(response.body.error.message).toMatch(
        /not allowed to change the power state of this guest; your "proxmox\.guest\.power" permission does not cover it/,
      );
    }
    // Through an entity, a guest that is gone is said to be gone.
    expect(
      (
        await post('/entities/component/default/shop/power', {
          action: 'start',
        })
      ).status,
    ).toBe(404);
    expect(posts(requests)).toEqual([
      '/nodes/pve1/qemu/101/status/start',
      '/nodes/pve1/qemu/101/status/shutdown',
    ]);
    expect(auditEvent.success).toHaveBeenCalledTimes(2);
    expect(auditEvent.fail).toHaveBeenCalledTimes(4);
    expect(auditEvent.fail).toHaveBeenCalledWith({
      error: expect.objectContaining({ name: 'NotAllowedError' }),
    });
    // Reading is not what this permission is about.
    expect(
      (await asUser('/inventory/instances/pve.example.com:8006/guests/102'))
        .status,
    ).toBe(200);

    // By address the guest also has to be one the caller may view.
    const limitedView = setup({
      proxmox: powered(),
      conditions: {
        [INVENTORY]: proxmoxConditions.isInPool({ pools: ['pool-dev'] }),
      },
    });
    const byAddress = await limitedView.post(ADDRESS, { action: 'start' });
    expect(byAddress.status).toBe(403);
    expect(byAddress.body.error.message).toContain(INVENTORY);
    expect(posts(limitedView.requests)).toEqual([]);
    expect((await limitedView.post(SINGLE, { action: 'start' })).status).toBe(
      200,
    );
  });

  it('reports what Proxmox refuses, without secrets, and audits the failure', async () => {
    const proxmox = powered().on('POST', '/nodes/pve1/qemu/101/status/stop', {
      status: 403,
      raw: `Permission check failed (/vms/101, VM.PowerMgmt) ${SECRET}`,
    });
    const { post, auditEvent } = setup({ proxmox });

    const response = await post(SINGLE, { action: 'stop' });
    expect(response.status).toBe(403);
    expect(response.body.error.message).toContain('VM.PowerMgmt');
    expect(JSON.stringify(response.body)).not.toContain(SECRET);
    expect(auditEvent.fail).toHaveBeenCalledWith({
      error: expect.objectContaining({ name: 'NotAllowedError' }),
    });
    expect(auditEvent.success).not.toHaveBeenCalled();
  });
});

describe('createRouter guest information', () => {
  const SINGLE = '/entities/component/default/shop-web/guest-info';
  const MEMBER = '/entities/component/default/shop-pair/guests/101/guest-info';
  const ADDRESS =
    '/inventory/instances/pve.example.com:8006/guests/201/guest-info';

  const withGuests = () =>
    shopProxmox()
      .on('GET', '/nodes/pve1/qemu/101/config', { data: { agent: 1 } })
      .on('GET', '/nodes/pve1/qemu/101/agent/network-get-interfaces', {
        data: {
          result: [
            {
              name: 'eth0',
              'ip-addresses': [{ 'ip-address': '10.0.0.5', prefix: 24 }],
            },
          ],
        },
      })
      .on('GET', '/nodes/pve1/qemu/101/agent/get-osinfo', {
        data: { result: { 'pretty-name': 'Debian GNU/Linux 12 (bookworm)' } },
      })
      .on('GET', '/nodes/pve1/qemu/101/agent/get-host-name', {
        data: { result: { 'host-name': 'web-01' } },
      })
      .on('GET', '/nodes/pve1/lxc/201/interfaces', {
        data: [{ name: 'eth0', inet: '10.0.0.7/24' }],
      });

  it('answers by entity, by group member and by address, with only read requests', async () => {
    const { asUser, requests } = setup({ proxmox: withGuests() });
    const vm = {
      type: 'vm',
      vmid: 101,
      name: 'web-01',
      interfaces: [{ name: 'eth0', addresses: ['10.0.0.5/24'] }],
      hostname: 'web-01',
      os: 'Debian GNU/Linux 12 (bookworm)',
    };

    const single = await asUser(SINGLE);
    expect(single.status).toBe(200);
    expect(single.body).toEqual(vm);

    const member = await asUser(MEMBER);
    expect(member.status).toBe(200);
    expect(member.body).toEqual(vm);

    const address = await asUser(ADDRESS);
    expect(address.status).toBe(200);
    expect(address.body).toEqual({
      type: 'container',
      vmid: 201,
      name: 'cache-01',
      interfaces: [{ name: 'eth0', addresses: ['10.0.0.7/24'] }],
    });

    // A stopped guest is a successful answer with the reason.
    const stopped = await asUser(
      '/entities/component/default/shop-pair/guests/102/guest-info',
    );
    expect(stopped.status).toBe(200);
    expect(stopped.body.unavailable.reason).toBe('stopped');

    expect(requests().every(r => r.method === 'GET')).toBe(true);
  });

  it('follows the access rules of the details next to it', async () => {
    const { app, asUser, requests } = setup({ proxmox: withGuests() });

    expect((await request(app).get(SINGLE)).status).toBe(401);
    expect((await request(app).get(ADDRESS)).status).toBe(401);
    expect(requests()).toEqual([]);

    for (const [path, status, name] of [
      // Not a single guest: a group, a node.
      ['/entities/component/default/shop-pair/guest-info', 400, 'InputError'],
      ['/entities/component/default/shop-tagged/guest-info', 400, 'InputError'],
      // Outside the group, and not a group at all.
      [
        '/entities/component/default/shop-pair/guests/300/guest-info',
        404,
        'NotFoundError',
      ],
      [
        '/entities/component/default/shop-web/guests/101/guest-info',
        404,
        'NotFoundError',
      ],
      ['/entities/component/default/missing/guest-info', 404, 'NotFoundError'],
      [
        '/inventory/instances/pve.example.com:8006/guests/abc/guest-info',
        400,
        'InputError',
      ],
      [
        '/inventory/instances/pve.example.com:8006/guests/999/guest-info',
        404,
        'NotFoundError',
      ],
    ] as const) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, status]);
      expect(response.body.error.name).toBe(name);
    }

    // By address it takes the inventory permission; by entity it does not.
    const denied = setup({
      proxmox: withGuests(),
      denied: [proxmoxInventoryReadPermission.name],
    });
    const refused = await denied.asUser(ADDRESS);
    expect(refused.status).toBe(403);
    expect(refused.body.error.name).toBe('NotAllowedError');
    expect(denied.requests()).toEqual([]);
    expect((await denied.asUser(SINGLE)).status).toBe(200);
    expect((await denied.asUser(MEMBER)).status).toBe(200);
  });
});

describe('createRouter protection', () => {
  const SINGLE = '/entities/component/default/shop-web/protection';
  const MEMBER = '/entities/component/default/shop-pair/guests/101/protection';
  const ADDRESS =
    '/inventory/instances/pve.example.com:8006/guests/101/protection';

  const withBackups = () =>
    shopProxmox()
      .on('GET', '/nodes/pve1/qemu/101/snapshot', {
        data: [{ name: 'current' }, { name: 'clean', snaptime: 1_700_000_000 }],
      })
      .on('GET', '/nodes/pve1/storage', {
        data: [{ storage: 'local', enabled: 1, active: 1 }],
      })
      .on('GET', '/nodes/pve1/storage/local/content', {
        data: [{ volid: 'local:backup/a.vma.zst', ctime: 1_700_000_500 }],
      })
      .on('GET', '/cluster/backup-info/not-backed-up', {
        data: [{ vmid: 101 }],
      });

  it('answers by entity, by group member and by address, with only read requests', async () => {
    const { asUser, requests } = setup({ proxmox: withBackups() });
    const expected = {
      type: 'vm',
      vmid: 101,
      name: 'web-01',
      template: false,
      snapshots: [{ name: 'clean', time: 1_700_000_000 }],
      backups: [
        {
          volumeId: 'local:backup/a.vma.zst',
          storage: 'local',
          time: 1_700_000_500,
        },
      ],
      backupJob: false,
      warnings: [],
    };

    for (const path of [SINGLE, MEMBER, ADDRESS]) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, 200]);
      expect(response.body).toEqual(expected);
    }
    expect(requests().every(r => r.method === 'GET')).toBe(true);
  });

  it('follows the access rules of the details next to it', async () => {
    const { app, asUser, requests } = setup({ proxmox: withBackups() });

    expect((await request(app).get(SINGLE)).status).toBe(401);
    expect((await request(app).get(ADDRESS)).status).toBe(401);
    expect(requests()).toEqual([]);

    for (const [path, status, name] of [
      ['/entities/component/default/shop-pair/protection', 400, 'InputError'],
      [
        '/entities/component/default/shop-pair/guests/300/protection',
        404,
        'NotFoundError',
      ],
      [
        '/entities/component/default/shop-web/guests/101/protection',
        404,
        'NotFoundError',
      ],
      ['/entities/component/default/missing/protection', 404, 'NotFoundError'],
      [
        '/inventory/instances/pve.example.com:8006/guests/999/protection',
        404,
        'NotFoundError',
      ],
    ] as const) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, status]);
      expect(response.body.error.name).toBe(name);
    }

    // By address it takes the inventory permission; by entity it does not.
    const denied = setup({
      proxmox: withBackups(),
      denied: [proxmoxInventoryReadPermission.name],
    });
    const refused = await denied.asUser(ADDRESS);
    expect(refused.status).toBe(403);
    expect(refused.body.error.name).toBe('NotAllowedError');
    expect(denied.requests()).toEqual([]);
    expect((await denied.asUser(SINGLE)).status).toBe(200);
    expect((await denied.asUser(MEMBER)).status).toBe(200);
  });
});

describe('createRouter tasks', () => {
  const GUEST = '/entities/component/default/shop-web/tasks';
  const NODE = '/entities/resource/default/shop-node/tasks';
  const MEMBER = '/entities/component/default/shop-pair/guests/101/tasks';
  const BY_ID = '/inventory/instances/pve.example.com:8006/guests/101/tasks';
  const BY_NAME = '/inventory/instances/pve.example.com:8006/nodes/pve1/tasks';

  const withTasks = () =>
    FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          { type: 'node', node: 'pve1', status: 'online' },
          { type: 'qemu', vmid: 101, name: 'web-01', node: 'pve1' },
          { type: 'qemu', vmid: 102, name: 'db-01', node: 'pve1' },
          { type: 'qemu', vmid: 300, name: 'other', node: 'pve1' },
        ],
      })
      .on('GET', '/nodes/pve1/tasks', asked => ({
        data: [
          {
            upid: 'UPID:pve1:1:2:3:qmstart:101:root@pam:',
            type: 'qmstart',
            id: '101',
            user: 'root@pam',
            starttime: 1_700_000_000,
            endtime: 1_700_000_001,
            status: 'start failed: QEMU exited with code 1',
          },
          ...(asked.query.get('errors') === '1'
            ? []
            : [
                {
                  upid: 'UPID:pve1:1:2:4:qmcreate:101:root@pam:',
                  type: 'qmcreate',
                  id: '101',
                  starttime: 1_699_999_000,
                  endtime: 1_699_999_001,
                  status: 'OK',
                },
              ]),
        ],
      }));

  it('answers for a guest and a node, by entity, by group member and by address', async () => {
    const { asUser, requests } = setup({ proxmox: withTasks() });

    for (const path of [GUEST, MEMBER, BY_ID]) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, 200]);
      expect(response.body).toMatchObject({
        type: 'vm',
        vmid: 101,
        node: 'pve1',
        errorsOnly: false,
      });
      expect(
        response.body.tasks.map((task: { outcome: string }) => task.outcome),
      ).toEqual(['failed', 'ok']);
    }
    for (const path of [NODE, BY_NAME]) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, 200]);
      expect(response.body).toMatchObject({ type: 'node', node: 'pve1' });
      expect(response.body).not.toHaveProperty('vmid');
    }

    // Failures only, when asked for.
    for (const path of [GUEST, NODE, MEMBER, BY_ID, BY_NAME]) {
      const failed = await asUser(`${path}?errors=true`);
      expect(failed.body.errorsOnly).toBe(true);
      expect(failed.body.tasks).toHaveLength(1);
      expect(failed.body.tasks[0].message).toBe(
        'start failed: QEMU exited with code 1',
      );
      expect((await asUser(`${path}?errors=false`)).body.tasks).toHaveLength(2);
    }
    expect(requests().every(r => r.method === 'GET')).toBe(true);
  });

  it('follows the access rules of the details next to it and checks its input', async () => {
    const { app, asUser, requests } = setup({ proxmox: withTasks() });

    for (const path of [GUEST, NODE, BY_ID, BY_NAME]) {
      expect((await request(app).get(path)).status).toBe(401);
    }
    expect(requests()).toEqual([]);

    for (const [path, status, name] of [
      // Neither a single guest nor a node.
      ['/entities/component/default/shop-pair/tasks', 400, 'InputError'],
      ['/entities/component/default/shop-tagged/tasks', 400, 'InputError'],
      ['/entities/component/default/missing/tasks', 404, 'NotFoundError'],
      [
        '/entities/component/default/shop-pair/guests/300/tasks',
        404,
        'NotFoundError',
      ],
      [
        '/inventory/instances/pve.example.com:8006/guests/999/tasks',
        404,
        'NotFoundError',
      ],
      [
        '/inventory/instances/pve.example.com:8006/nodes/nope/tasks',
        404,
        'NotFoundError',
      ],
      [`${GUEST}?errors=yes`, 400, 'InputError'],
      [`${BY_NAME}?errors=1`, 400, 'InputError'],
    ] as const) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, status]);
      expect(response.body.error.name).toBe(name);
    }

    // By address it takes the inventory permission; by entity it does not.
    const denied = setup({
      proxmox: withTasks(),
      denied: [proxmoxInventoryReadPermission.name],
    });
    for (const path of [BY_ID, BY_NAME]) {
      const refused = await denied.asUser(path);
      expect(refused.status).toBe(403);
      expect(refused.body.error.name).toBe('NotAllowedError');
    }
    expect(denied.requests()).toEqual([]);
    expect((await denied.asUser(GUEST)).status).toBe(200);
    expect((await denied.asUser(NODE)).status).toBe(200);
    expect((await denied.asUser(MEMBER)).status).toBe(200);
  });
});

describe('createRouter health', () => {
  const INSTANCE_ENTITY = '/entities/resource/default/shop-instance/health';
  const BY_HOST = '/inventory/instances/pve.example.com:8006/health';

  const healthy = () =>
    FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          { type: 'node', node: 'pve1', status: 'online' },
          { type: 'qemu', vmid: 101, name: 'web-01', node: 'pve1' },
        ],
      })
      .on('GET', '/cluster/status', {
        data: [{ type: 'cluster', name: 'lab', quorate: 1 }],
      })
      .on('GET', '/cluster/ha/status/current', { data: [] })
      .on('GET', '/cluster/ceph/status', {
        data: { health: { status: 'HEALTH_OK', checks: {} } },
      })
      .on('GET', '/nodes/pve1/apt/update', { data: [{}, {}] });

  it('answers for an instance by entity and by host, and for nothing else', async () => {
    const { app, asUser, requests } = setup({ proxmox: healthy() });

    for (const path of [INSTANCE_ENTITY, BY_HOST]) {
      expect((await request(app).get(path)).status).toBe(401);
    }
    expect(requests()).toEqual([]);

    for (const path of [INSTANCE_ENTITY, BY_HOST]) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, 200]);
      expect(response.body).toEqual({
        level: 'ok',
        cluster: { name: 'lab', quorate: true },
        nodes: [{ node: 'pve1', status: 'online', pendingUpdates: 2 }],
        ha: { services: [] },
        ceph: { status: 'HEALTH_OK', checks: [] },
        warnings: [],
      });
    }
    expect(requests().every(r => r.method === 'GET')).toBe(true);

    // A guest, a group and a node have no health of an instance.
    const before = requests().length;
    for (const [path, status, name] of [
      ['/entities/component/default/shop-web/health', 400, 'InputError'],
      ['/entities/component/default/shop-pair/health', 400, 'InputError'],
      ['/entities/resource/default/shop-node/health', 400, 'InputError'],
      ['/entities/component/default/missing/health', 404, 'NotFoundError'],
      ['/entities/component/default/unrelated/health', 404, 'NotFoundError'],
      [
        '/inventory/instances/other.example.com:8006/health',
        404,
        'NotFoundError',
      ],
    ] as const) {
      const response = await asUser(path);
      expect([path, response.status]).toEqual([path, status]);
      expect(response.body.error.name).toBe(name);
    }
    expect(requests()).toHaveLength(before);

    // By host it takes the inventory permission; by entity it does not.
    const denied = setup({
      proxmox: healthy(),
      denied: [proxmoxInventoryReadPermission.name],
    });
    const refused = await denied.asUser(BY_HOST);
    expect(refused.status).toBe(403);
    expect(refused.body.error.name).toBe('NotAllowedError');
    expect(denied.requests()).toEqual([]);
    expect((await denied.asUser(INSTANCE_ENTITY)).status).toBe(200);
  });
});

describe('createRouter permissions', () => {
  const INVENTORY = 'proxmox.inventory.read';
  const ENTITY = 'proxmox.entity.read';
  const USAGE = 'proxmox.usage.read';
  const INFO = 'proxmox.guest.info.read';
  const PROTECTION = 'proxmox.guest.protection.read';
  const HEALTH = 'proxmox.health.read';
  const TASKS = 'proxmox.task.read';
  const GUEST = '/entities/resource/default/pve.example.com-8006-100';
  const MEMBER = '/entities/component/default/shop-pair/guests/101';
  const HOME = '/inventory/instances/pve.example.com:8006';

  /** Every route that reads, and the permissions it asks for, in order. */
  const ROUTES: Array<[string, string[]]> = [
    [`${GUEST}/details`, [ENTITY]],
    [`${GUEST}/usage`, [ENTITY, USAGE]],
    [`${GUEST}/guest-info`, [ENTITY, INFO]],
    [`${GUEST}/protection`, [ENTITY, PROTECTION]],
    [`${GUEST}/tasks`, [ENTITY, TASKS]],
    ['/entities/resource/default/shop-instance/health', [ENTITY, HEALTH]],
    [`${MEMBER}/details`, [ENTITY]],
    [`${MEMBER}/usage`, [ENTITY, USAGE]],
    [`${MEMBER}/guest-info`, [ENTITY, INFO]],
    [`${MEMBER}/protection`, [ENTITY, PROTECTION]],
    [`${MEMBER}/tasks`, [ENTITY, TASKS]],
    ['/inventory', [INVENTORY]],
    ['/inventory/pools', [INVENTORY]],
    ['/inventory/os-templates', [INVENTORY]],
    [HOME, [INVENTORY]],
    [`${HOME}/nodes/pve1`, [INVENTORY]],
    [`${HOME}/guests/100`, [INVENTORY]],
    [`${HOME}/usage`, [INVENTORY, USAGE]],
    [`${HOME}/nodes/pve1/usage`, [INVENTORY, USAGE]],
    [`${HOME}/guests/100/usage`, [INVENTORY, USAGE]],
    [`${HOME}/guests/100/guest-info`, [INVENTORY, INFO]],
    [`${HOME}/guests/100/protection`, [INVENTORY, PROTECTION]],
    [`${HOME}/health`, [INVENTORY, HEALTH]],
    [`${HOME}/guests/100/tasks`, [INVENTORY, TASKS]],
    [`${HOME}/nodes/pve1/tasks`, [INVENTORY, TASKS]],
    ['/reports', [INVENTORY, 'proxmox.report.read']],
    ['/capacity', [INVENTORY, 'proxmox.capacity.read']],
    ['/maintenance', [INVENTORY, 'proxmox.maintenance.read']],
  ];

  it('asks every route for the permissions of what it serves, and reads nothing without them', async () => {
    const all = [...new Set(ROUTES.flatMap(([, needed]) => needed))];
    expect(all).toHaveLength(10);

    for (const permission of all) {
      const { asUser, permissions, requests } = setup({
        denied: [permission],
      });
      for (const [route, needed] of ROUTES) {
        if (!needed.includes(permission)) {
          continue;
        }
        const response = await asUser(route);
        expect([route, response.status]).toEqual([route, 403]);
        expect(response.body.error.message).toContain(
          `it requires the "${permission}" permission`,
        );
        // One question to the policy, about all the route needs.
        expect(permissions.authorizeConditional).toHaveBeenLastCalledWith(
          needed.map(name => ({
            permission: expect.objectContaining({ name }),
          })),
          { credentials: mockCredentials.user() },
        );
      }
      expect(requests()).toHaveLength(0);
    }

    // Who may not see the guest of an entity may not start it either.
    const { post, requests } = setup({ denied: [ENTITY] });
    for (const path of [`${GUEST}/power`, `${MEMBER}/power`]) {
      const response = await post(path, { action: 'start' });
      expect([path, response.status]).toEqual([path, 403]);
      expect(response.body.error.message).toContain(ENTITY);
    }
    expect(requests()).toHaveLength(0);
  });

  it('limits what is read through an entity to what a conditional decision covers', async () => {
    const PAIR = '/entities/component/default/shop-pair';
    const TAGGED = '/entities/component/default/shop-tagged';
    const { asUser, post } = setup({
      proxmox: shopProxmox(),
      conditions: {
        // The guests 101 and 102 are in the pool, 201 is not.
        [ENTITY]: proxmoxConditions.isInPool({ pools: ['pool-prod'] }),
        [USAGE]: proxmoxConditions.hasTag({ tags: ['web'] }),
      },
    });
    const statusOf = async (path: string) => (await asUser(path)).status;

    expect(await statusOf(`${PAIR}/details`)).toBe(200);
    expect(await statusOf(`${PAIR}/guests/102/details`)).toBe(200);

    // A group is covered with every member, or not at all; a member that
    // is covered can still be read by itself.
    const group = await asUser(`${TAGGED}/details`);
    expect(group.status).toBe(403);
    expect(group.body.error.message).toBe(
      `You are not allowed to view the Proxmox resources of catalog entities here; your "${ENTITY}" permission does not cover it`,
    );
    expect(await statusOf(`${TAGGED}/guests/102/details`)).toBe(200);
    expect(await statusOf(`${TAGGED}/guests/201/details`)).toBe(403);
    // A node is in no pool.
    expect(await statusOf('/entities/resource/default/shop-node/details')).toBe(
      403,
    );
    const refusedPower = await post(`${TAGGED}/guests/201/power`, {
      action: 'start',
    });
    expect(refusedPower.status).toBe(403);
    expect(refusedPower.body.error.message).toContain(ENTITY);

    // Each permission is decided by itself: the history of the guest that
    // is tagged, and not of the other one of the same entity.
    expect(await statusOf(`${PAIR}/guests/101/usage`)).toBe(200);
    const history = await asUser(`${PAIR}/guests/102/usage`);
    expect(history.status).toBe(403);
    expect(history.body.error.message).toContain(
      `your "${USAGE}" permission does not cover it`,
    );
    expect(await statusOf(`${PAIR}/usage`)).toBe(403);
  });

  it('says what the user may do, for a view to leave out the rest', async () => {
    const { app, asUser, requests } = setup({
      denied: ['proxmox.report.read', 'proxmox.guest.power'],
      conditions: {
        [INVENTORY]: proxmoxConditions.hasTag({ tags: ['prod'] }),
      },
    });

    const response = await asUser('/access');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      permissions: {
        'proxmox.inventory.read': 'limited',
        'proxmox.entity.read': 'allowed',
        'proxmox.usage.read': 'allowed',
        'proxmox.guest.info.read': 'allowed',
        'proxmox.guest.protection.read': 'allowed',
        'proxmox.health.read': 'allowed',
        'proxmox.task.read': 'allowed',
        'proxmox.report.read': 'denied',
        'proxmox.capacity.read': 'allowed',
        'proxmox.maintenance.read': 'allowed',
        'proxmox.guest.power': 'denied',
        'proxmox.guest.create': 'allowed',
        'proxmox.guest.update': 'allowed',
        'proxmox.guest.delete': 'allowed',
        'proxmox.guest.migrate': 'allowed',
        'proxmox.pool.manage': 'allowed',
      },
    });
    expect((await request(app).get('/access')).status).toBe(401);
    expect(requests()).toHaveLength(0);
  });
});

describe('createRouter audit events', () => {
  const GUEST = '/entities/resource/default/pve.example.com-8006-100';
  const HOME = '/inventory/instances/pve.example.com:8006';
  const created = (auditor: { createEvent: unknown }) =>
    (auditor.createEvent as jest.Mock).mock.calls.map(([event]) => ({
      eventId: event.eventId,
      severityLevel: event.severityLevel,
      meta: event.meta,
      withRequest: Boolean(event.request),
    }));

  it('leaves a trace of every refusal, and of a refused change in its own event', async () => {
    const denied = setup({
      denied: ['proxmox.task.read', 'proxmox.guest.power'],
      conditions: {
        'proxmox.inventory.read': proxmoxConditions.hasTag({ tags: ['none'] }),
      },
    });

    // What is allowed leaves none: reads are not recorded by default.
    expect((await denied.asUser(`${GUEST}/details`)).status).toBe(200);
    expect(created(denied.auditor)).toEqual([]);

    expect((await denied.asUser(`${GUEST}/tasks`)).status).toBe(403);
    expect((await denied.asUser(`${HOME}/guests/100`)).status).toBe(403);
    expect(created(denied.auditor)).toEqual([
      {
        eventId: 'access-denied',
        severityLevel: 'low',
        meta: {
          permission: 'proxmox.task.read',
          route: '/entities/:kind/:namespace/:name/tasks',
          entityRef: 'resource:default/pve.example.com-8006-100',
        },
        withRequest: true,
      },
      {
        eventId: 'access-denied',
        severityLevel: 'low',
        meta: {
          // Not covered by the conditions of the permission.
          permission: 'proxmox.inventory.read',
          route: '/inventory/instances/:instance/guests/:vmid',
          instance: 'pve.example.com:8006',
          vmid: '100',
        },
        withRequest: true,
      },
    ]);
    expect(denied.auditEvent.fail).toHaveBeenCalledTimes(2);
    expect(denied.auditEvent.fail).toHaveBeenLastCalledWith({
      error: expect.objectContaining({
        name: 'NotAllowedError',
        message: expect.stringContaining('does not cover it'),
      }),
    });
    expect(denied.auditEvent.success).not.toHaveBeenCalled();

    // A refused power request fails its own event, and writes no second.
    const power = await denied.post(`${GUEST}/power`, { action: 'stop' });
    expect(power.status).toBe(403);
    expect(created(denied.auditor).slice(2)).toEqual([
      expect.objectContaining({
        eventId: 'guest-power',
        severityLevel: 'medium',
      }),
    ]);
    expect(denied.auditEvent.fail).toHaveBeenCalledTimes(3);

    // Who is not signed in was not refused by a permission.
    expect((await request(denied.app).get(`${GUEST}/tasks`)).status).toBe(401);
    expect(created(denied.auditor)).toHaveLength(3);
  });

  it('records sensitive reads when asked to, the same read once per interval and user', async () => {
    let now = 1_000_000;
    const { app, asUser, auditor, auditEvent } = setup({
      audit: { reads: true, readsRepeatMs: 300_000, now: () => now },
    });
    const ok = async (path: string) =>
      expect([path, (await asUser(path)).status]).toEqual([path, 200]);

    // A view that reads every few seconds.
    for (let i = 0; i < 12; i++) {
      await ok(`${GUEST}/details`);
      now += 5_000;
    }
    expect(created(auditor)).toEqual([
      {
        eventId: 'guest-fetch',
        severityLevel: 'low',
        meta: { entityRef: 'resource:default/pve.example.com-8006-100' },
        withRequest: true,
      },
    ]);
    expect(auditEvent.success).toHaveBeenCalledTimes(1);

    // Another user, and the same user after the interval.
    const other = await request(app)
      .get(`${GUEST}/details`)
      .set('Authorization', mockCredentials.user.header('user:default/other'));
    expect(other.status).toBe(200);
    now += 300_000;
    await ok(`${GUEST}/details`);
    expect(created(auditor).map(event => event.eventId)).toEqual([
      'guest-fetch',
      'guest-fetch',
      'guest-fetch',
    ]);

    await ok(`${HOME}/guests/100`);
    await ok(`${GUEST}/guest-info`);
    await ok(`${HOME}/guests/100/guest-info`);
    await ok('/inventory');
    await ok('/inventory');
    // What is not sensitive is not recorded.
    await ok(`${GUEST}/protection`);
    await ok('/inventory/pools');
    expect(created(auditor).slice(3)).toEqual([
      {
        eventId: 'guest-fetch',
        severityLevel: 'low',
        meta: { instance: 'pve.example.com:8006', vmid: '100' },
        withRequest: true,
      },
      expect.objectContaining({
        eventId: 'guest-info-fetch',
        meta: { entityRef: 'resource:default/pve.example.com-8006-100' },
      }),
      expect.objectContaining({
        eventId: 'guest-info-fetch',
        meta: { instance: 'pve.example.com:8006', vmid: '100' },
      }),
      {
        eventId: 'inventory-fetch',
        severityLevel: 'low',
        meta: {},
        withRequest: true,
      },
    ]);
    expect(auditEvent.fail).not.toHaveBeenCalled();

    // With no interval, every read is recorded.
    const every = setup({ audit: { reads: true, readsRepeatMs: 0 } });
    await every.asUser(`${GUEST}/details`);
    await every.asUser(`${GUEST}/details`);
    expect(created(every.auditor)).toHaveLength(2);
  });
});
