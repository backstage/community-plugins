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

import { ProxmoxClient } from './ProxmoxClient';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

describe('ProxmoxClient', () => {
  const fetchMock = jest.fn();
  const client = new ProxmoxClient({
    discoveryApi: {
      getBaseUrl: async pluginId => `http://localhost:7007/api/${pluginId}`,
    },
    fetchApi: { fetch: fetchMock },
  });

  beforeEach(() => fetchMock.mockReset());

  it('reads the details of an entity by its reference', async () => {
    fetchMock.mockImplementation(async () =>
      json({ type: 'vm', vmid: 100, name: 'web-01' }),
    );

    await expect(
      client.getEntityDetails('Component:default/shop'),
    ).resolves.toEqual({ type: 'vm', vmid: 100, name: 'web-01' });
    // The namespace defaults, and unusual names are escaped.
    await client.getEntityDetails('resource:pve.example.com-8006-100');
    await client.getEntityDetails('API:team a/x');

    expect(fetchMock.mock.calls).toEqual([
      [
        'http://localhost:7007/api/proxmox/entities/component/default/shop/details',
      ],
      [
        'http://localhost:7007/api/proxmox/entities/resource/default/pve.example.com-8006-100/details',
      ],
      ['http://localhost:7007/api/proxmox/entities/api/team%20a/x/details'],
    ]);
  });

  it('reads the inventory and the details of single resources', async () => {
    fetchMock.mockImplementation(async () => json({ ok: true }));

    await expect(client.getInventory()).resolves.toEqual({ ok: true });
    await client.getInstanceDetails('pve.example.com:8006');
    await client.getNodeDetails('pve.example.com:8006', 'pve 1');
    await client.getGuestDetails('pve.example.com:8006', 100);

    const base = 'http://localhost:7007/api/proxmox/inventory';
    expect(fetchMock.mock.calls).toEqual([
      [base],
      [`${base}/instances/pve.example.com%3A8006`],
      [`${base}/instances/pve.example.com%3A8006/nodes/pve%201`],
      [`${base}/instances/pve.example.com%3A8006/guests/100`],
    ]);

    // What Proxmox says now, not what the backend read a moment ago.
    await client.getInventory({ fresh: true });
    await client.getInventory({ fresh: false });
    expect(fetchMock.mock.calls.slice(4)).toEqual([
      [`${base}?fresh=true`],
      [base],
    ]);

    fetchMock.mockResolvedValueOnce(
      json(
        {
          error: {
            name: 'NotAllowedError',
            message:
              'You are not allowed to view the Proxmox inventory; it requires the "proxmox.inventory.read" permission',
          },
          response: { statusCode: 403 },
        },
        403,
      ),
    );
    await expect(client.getInventory()).rejects.toMatchObject({
      name: 'ResponseError',
      body: {
        error: {
          name: 'NotAllowedError',
          message: expect.stringContaining('proxmox.inventory.read'),
        },
      },
    });
  });

  it('reads the usage history of an entity and of single resources', async () => {
    const history = { type: 'vm', timeframe: 'hour', points: [{ time: 1 }] };
    fetchMock.mockImplementation(async () => json(history));

    await expect(
      client.getEntityUsageHistory('Component:default/shop'),
    ).resolves.toEqual(history);
    await client.getInstanceUsageHistory('pve.example.com:8006');
    await client.getNodeUsageHistory('pve.example.com:8006', 'pve 1');
    await client.getGuestUsageHistory('pve.example.com:8006', 100);
    await client.getEntityGuestUsageHistory('Component:default/shop', 102);
    await client.getEntityGuestDetails('Component:default/my shop', 102);

    const base = 'http://localhost:7007/api/proxmox';
    const instance = `${base}/inventory/instances/pve.example.com%3A8006`;
    expect(fetchMock.mock.calls).toEqual([
      [`${base}/entities/component/default/shop/usage`],
      [`${instance}/usage`],
      [`${instance}/nodes/pve%201/usage`],
      [`${instance}/guests/100/usage`],
      [`${base}/entities/component/default/shop/guests/102/usage`],
      [`${base}/entities/component/default/my%20shop/guests/102/details`],
    ]);

    fetchMock.mockResolvedValueOnce(
      json(
        {
          error: { name: 'NotFoundError', message: 'no node named "pve 1"' },
          response: { statusCode: 404 },
        },
        404,
      ),
    );
    await expect(
      client.getNodeUsageHistory('pve.example.com:8006', 'pve 1'),
    ).rejects.toMatchObject({
      name: 'ResponseError',
      body: { error: { name: 'NotFoundError' } },
    });
  });

  it('reads the guest information and the protection of an entity, a group member and a guest by address', async () => {
    const info = { type: 'vm', vmid: 100, interfaces: [] };
    fetchMock.mockImplementation(async () => json(info));

    await expect(
      client.getEntityGuestInfo('Component:default/my shop'),
    ).resolves.toEqual(info);
    await client.getEntityGuestInfo('Component:default/shop', 102);
    await client.getGuestInfo('pve.example.com:8006', 100);
    await client.getEntityGuestProtection('Component:default/my shop');
    await client.getEntityGuestProtection('Component:default/shop', 102);
    await client.getGuestProtection('pve.example.com:8006', 100);

    const base = 'http://localhost:7007/api/proxmox';
    expect(fetchMock.mock.calls).toEqual([
      [`${base}/entities/component/default/my%20shop/guest-info`],
      [`${base}/entities/component/default/shop/guests/102/guest-info`],
      [
        `${base}/inventory/instances/pve.example.com%3A8006/guests/100/guest-info`,
      ],
      [`${base}/entities/component/default/my%20shop/protection`],
      [`${base}/entities/component/default/shop/guests/102/protection`],
      [
        `${base}/inventory/instances/pve.example.com%3A8006/guests/100/protection`,
      ],
    ]);
  });

  it('reads the health of an instance by entity and by host', async () => {
    const health = { level: 'ok', nodes: [], warnings: [] };
    fetchMock.mockImplementation(async () => json(health));
    const base = 'http://localhost:7007/api/proxmox';

    await expect(
      client.getEntityHealth('Resource:default/my cluster'),
    ).resolves.toEqual(health);
    await expect(
      client.getInstanceHealth('pve.example.com:8006'),
    ).resolves.toEqual(health);
    expect(fetchMock.mock.calls).toEqual([
      [`${base}/entities/resource/default/my%20cluster/health`],
      [`${base}/inventory/instances/pve.example.com%3A8006/health`],
    ]);
  });

  it('asks for a timeframe of the usage history, unless it is the hour', async () => {
    const history = { type: 'vm', timeframe: 'week', points: [] };
    fetchMock.mockImplementation(async () => json(history));
    const base = 'http://localhost:7007/api/proxmox';

    await expect(
      client.getEntityUsageHistory('Component:default/shop', 'week'),
    ).resolves.toEqual(history);
    await client.getEntityUsageHistory('Component:default/shop', 'hour');
    await client.getEntityUsageHistory('Component:default/shop');
    await client.getEntityGuestUsageHistory(
      'Component:default/shop',
      102,
      'day',
    );
    await client.getInstanceUsageHistory('pve.example.com:8006', 'year');
    await client.getNodeUsageHistory('pve.example.com:8006', 'pve 1', 'month');
    await client.getGuestUsageHistory('pve.example.com:8006', 100, 'day');
    await client.getGuestUsageHistory('pve.example.com:8006', 100);

    const inventory = `${base}/inventory/instances/pve.example.com%3A8006`;
    expect(fetchMock.mock.calls).toEqual([
      [`${base}/entities/component/default/shop/usage?timeframe=week`],
      [`${base}/entities/component/default/shop/usage`],
      [`${base}/entities/component/default/shop/usage`],
      [
        `${base}/entities/component/default/shop/guests/102/usage?timeframe=day`,
      ],
      [`${inventory}/usage?timeframe=year`],
      [`${inventory}/nodes/pve%201/usage?timeframe=month`],
      [`${inventory}/guests/100/usage?timeframe=day`],
      [`${inventory}/guests/100/usage`],
    ]);
  });

  it('reads the tasks of an entity, a group member, a guest and a node, all or the failed ones', async () => {
    const tasks = { type: 'vm', vmid: 100, node: 'pve1', tasks: [] };
    const base = 'http://localhost:7007/api/proxmox';
    fetchMock.mockImplementation(async () => json(tasks));

    await expect(
      client.getEntityTasks('Component:default/my shop'),
    ).resolves.toEqual(tasks);
    await client.getEntityTasks('Component:default/shop', {
      vmid: 102,
      errorsOnly: true,
    });
    await client.getEntityTasks('Resource:default/node', { errorsOnly: false });
    await client.getGuestTasks('pve.example.com:8006', 100);
    await client.getGuestTasks('pve.example.com:8006', 100, {
      errorsOnly: true,
    });
    await client.getNodeTasks('pve.example.com:8006', 'pve 1', {
      errorsOnly: true,
    });

    expect(fetchMock.mock.calls).toEqual([
      [`${base}/entities/component/default/my%20shop/tasks`],
      [`${base}/entities/component/default/shop/guests/102/tasks?errors=true`],
      [`${base}/entities/resource/default/node/tasks`],
      [`${base}/inventory/instances/pve.example.com%3A8006/guests/100/tasks`],
      [
        `${base}/inventory/instances/pve.example.com%3A8006/guests/100/tasks?errors=true`,
      ],
      [
        `${base}/inventory/instances/pve.example.com%3A8006/nodes/pve%201/tasks?errors=true`,
      ],
    ]);
  });

  it('posts power requests for an entity, a group member and a guest by address', async () => {
    const result = { action: 'start', vmid: 101, finished: true };
    fetchMock.mockImplementation(async () => json(result));

    await expect(
      client.setEntityGuestPower('Component:default/shop', 'start'),
    ).resolves.toEqual(result);
    await client.setEntityGuestPower('component:default/shop', 'reboot', 102);
    await client.setGuestPower('pve.example.com:8006', 101, 'stop');

    const base = 'http://localhost:7007/api/proxmox';
    const post = (action: string) => ({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    expect(fetchMock.mock.calls).toEqual([
      [`${base}/entities/component/default/shop/power`, post('start')],
      [
        `${base}/entities/component/default/shop/guests/102/power`,
        post('reboot'),
      ],
      [
        `${base}/instances/pve.example.com%3A8006/guests/101/power`,
        post('stop'),
      ],
    ]);

    fetchMock.mockResolvedValueOnce(
      json(
        {
          error: { name: 'NotAllowedError', message: 'proxmox.guest.power' },
          response: { statusCode: 403 },
        },
        403,
      ),
    );
    await expect(
      client.setEntityGuestPower('component:default/shop', 'stop'),
    ).rejects.toMatchObject({
      name: 'ResponseError',
      body: { error: { name: 'NotAllowedError' } },
    });
  });

  it('fails with the reason the backend gives', async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          error: {
            name: 'NotFoundError',
            message:
              'Proxmox connection "Homelab" has no virtual machine or container with the id 555',
          },
          response: { statusCode: 404 },
        },
        404,
      ),
    );
    await expect(
      client.getEntityDetails('component:default/shop'),
    ).rejects.toMatchObject({
      name: 'ResponseError',
      response: expect.objectContaining({ status: 404 }),
      body: {
        error: {
          name: 'NotFoundError',
          message: expect.stringContaining('the id 555'),
        },
      },
    });

    // A backend without the Proxmox plugin answers with something else.
    fetchMock.mockResolvedValueOnce(new Response('Not Found', { status: 404 }));
    await expect(
      client.getEntityDetails('component:default/shop'),
    ).rejects.toMatchObject({ name: 'ResponseError' });
  });
});
