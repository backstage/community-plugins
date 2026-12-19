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
import {
  DefaultProxmoxConnectionsService,
  ProxmoxClient,
  resolveProxmoxConnections,
} from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import express from 'express';
import request from 'supertest';
import { proxmoxPlugin } from '../plugin';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';
import { createRouter } from './router';

const SECRET = 'very-secret-token';

const connection = (title: string, host: string) => ({
  type: 'proxmox',
  title,
  baseUrl: `https://${host}`,
  auth: [{ method: 'token', tokenId: 'root@pam!t', secret: SECRET }],
});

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

function setup(options?: { proxmox?: FakeProxmox; connections?: object[] }) {
  const proxmox = options?.proxmox ?? proxmoxWithVm();
  const catalog = catalogServiceMock({ entities });
  const getEntityByRef = jest.spyOn(catalog, 'getEntityByRef');

  const app = express();
  app.use(
    createRouter({
      // Requests without an Authorization header are unauthenticated.
      httpAuth: mockServices.httpAuth({
        defaultCredentials: mockCredentials.none(),
      }),
      catalog,
      details: new ProxmoxDetailsService({
        connections: DefaultProxmoxConnectionsService.create(
          resolveProxmoxConnections({
            config: mockServices.rootConfig({
              data: {
                connections: options?.connections ?? [
                  connection('Homelab', 'pve.example.com:8006'),
                ],
              },
            }),
            pluginId: 'proxmox',
          }),
        ),
        logger: mockServices.logger.mock(),
        createClient: clientOptions =>
          ProxmoxClient.create({ ...clientOptions, fetchApi: proxmox.fetch }),
      }),
    }),
  );
  app.use(mockErrorHandler());

  const get = (path: string) =>
    request(app)
      .get(`/entities/${path}/details`)
      .set('Authorization', mockCredentials.user.header());

  return { app, get, proxmox, getEntityByRef };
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
