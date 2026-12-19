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
import { AuthorizeResult } from '@backstage/plugin-permission-common';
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
  entity('Component', 'shop-tagged', { 'proxmox.com/tag': 'shop' }),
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
}) {
  const proxmox = options?.proxmox ?? proxmoxWithVm();
  const connections = options?.connections ?? [
    connection('Homelab', 'pve.example.com:8006'),
  ];
  const { catalog, details, inventory, usage, requests } = createInventory({
    connections,
    proxmox:
      options?.proxmoxByTitle ??
      Object.fromEntries(connections.map(c => [c.title, proxmox])),
    entities,
  });
  const getEntityByRef = jest.spyOn(catalog, 'getEntityByRef');
  const permissions = mockServices.permissions.mock({
    authorize: jest.fn(async () => [
      { result: options?.permission ?? AuthorizeResult.ALLOW } as const,
    ]),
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
    }),
  );
  app.use(mockErrorHandler());

  const asUser = (path: string) =>
    request(app).get(path).set('Authorization', mockCredentials.user.header());
  const get = (path: string) => asUser(`/entities/${path}/details`);

  return { app, get, asUser, proxmox, getEntityByRef, permissions, requests };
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
    '/inventory/instances/pve.example.com:8006',
    '/inventory/instances/pve.example.com:8006/nodes/pve1',
    '/inventory/instances/pve.example.com:8006/guests/100',
  ];
  const twoInstances = () => ({
    connections: [HOMELAB, OFFICE],
    proxmoxByTitle: { Homelab: homelabProxmox(), Office: officeProxmox() },
  });

  it('serves the inventory and the details of any resource to an allowed user', async () => {
    const { asUser, permissions } = setup(twoInstances());

    const inventory = await asUser('/inventory');
    expect(inventory.status).toBe(200);
    expect(inventory.body.instances).toHaveLength(2);
    expect(inventory.body.nodes).toHaveLength(3);
    expect(inventory.body.guests).toHaveLength(4);
    expect(permissions.authorize).toHaveBeenLastCalledWith(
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

  it('rejects a denied user on every inventory route, but not on entity details', async () => {
    const { asUser, get, requests } = setup({
      ...twoInstances(),
      permission: AuthorizeResult.DENY,
    });

    for (const route of INVENTORY_ROUTES) {
      const response = await asUser(route);
      expect(response.status).toBe(403);
      expect(response.body.error.message).toMatch(/proxmox\.inventory\.read/);
    }
    expect(requests()).toHaveLength(0);

    // Entity details follow catalog access, not this permission.
    const entityDetails = await get(
      'resource/default/pve.example.com-8006-100',
    );
    expect(entityDetails.status).toBe(200);
    expect(entityDetails.body).toMatchObject({ type: 'vm', vmid: 100 });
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
    expect(permissions.authorize).not.toHaveBeenCalled();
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

  it('serves a group and its members to anyone who may read the entity', async () => {
    // Without the inventory permission: entity views follow catalog access.
    const { asUser, requests } = setup({
      proxmox: shopProxmox(),
      permission: AuthorizeResult.DENY,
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
      (await asUser(`${PAIR}/guests/101/usage?timeframe=day`)).status,
    ).toBe(400);
    expect((await request(app).get(`${PAIR}/guests/101/details`)).status).toBe(
      401,
    );
    expect((await request(app).get(`${PAIR}/guests/101/usage`)).status).toBe(
      401,
    );
    expect(requests()).toHaveLength(before);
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

  it('serves the history by entity to anyone who may read the entity', async () => {
    // Without the inventory permission: entity views follow catalog access.
    const { get, asUser, app, requests } = setup({
      ...homelab(),
      permission: AuthorizeResult.DENY,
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
    expect(
      (
        await asUser(
          '/entities/resource/default/pve.example.com-8006-100/usage?timeframe=hour',
        )
      ).status,
    ).toBe(200);

    const before = requests().length;
    expect(
      (await asUser('/entities/component/default/missing/usage')).status,
    ).toBe(404);
    expect(
      (
        await asUser(
          '/entities/resource/default/pve.example.com-8006-100/usage?timeframe=day',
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
    expect(
      (await allowed.asUser(`${INSTANCE}/usage?timeframe=week`)).status,
    ).toBe(400);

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
    expect(inventory.body).toEqual({ instances: [], nodes: [], guests: [] });

    const metadata = await request(server).get(
      '/api/proxmox/.well-known/backstage/permissions/metadata',
    );
    expect(metadata.status).toBe(200);
    expect(metadata.body.permissions).toContainEqual(
      expect.objectContaining({ name: 'proxmox.inventory.read' }),
    );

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
