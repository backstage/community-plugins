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

import { mockCredentials } from '@backstage/backend-test-utils';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import {
  createInventory,
  entity,
  GIB,
  HOMELAB,
  homelabProxmox,
  OFFICE,
  officeProxmox,
  SECRET,
  shopProxmox,
} from './__testUtils__/inventory';
import { storagesOf } from './ProxmoxInventoryService';

const credentials = mockCredentials.user();

const entities = [
  entity('Resource', 'pve.example.com-8006-100', {
    'proxmox.com/instance': 'pve.example.com:8006',
    'proxmox.com/node': 'pve1',
    'proxmox.com/vmid': '100',
  }),
  entity('Component', 'shop', {
    'proxmox.com/instance': 'Homelab',
    'proxmox.com/vmid': '100',
  }),
  entity('Resource', 'pve.example.com-8006-pve1', {
    'proxmox.com/instance': 'pve.example.com:8006',
    'proxmox.com/node': 'pve1',
  }),
  entity('Resource', 'pve.example.com-8006', {
    'proxmox.com/instance': 'pve.example.com:8006',
  }),
  // No instance: only matched when there is a single connection.
  entity('Component', 'legacy', { 'proxmox.com/vmid': '201' }),
  entity('Component', 'unrelated'),
];

describe('ProxmoxInventoryService', () => {
  it('lists the instances, nodes, storages and guests of all connections', async () => {
    const { inventory, requests } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: homelabProxmox(), Office: officeProxmox() },
      entities,
    });

    const result = await inventory.getInventory(credentials);

    expect(result.instances).toEqual([
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        webUrl: 'https://pve.example.com:8006',
        version: '8.4.1',
        clusterName: 'lab',
        nodeCount: 2,
        onlineNodeCount: 1,
        vmCount: 2,
        containerCount: 1,
        // Only the online node reports usage; the shared storage counts once.
        cpu: 0.1,
        cpus: 8,
        memory: { used: 8 * GIB, total: 32 * GIB },
        storage: { used: 210 * GIB, total: 1124 * GIB },
        entityRefs: ['resource:default/pve.example.com-8006'],
      },
      {
        connectionTitle: 'Office',
        instance: 'office.example.com:8006',
        webUrl: 'https://office.example.com:8006',
        version: '9.0.3',
        // A standalone node has no cluster name.
        clusterName: undefined,
        nodeCount: 1,
        onlineNodeCount: 1,
        vmCount: 0,
        containerCount: 1,
        entityRefs: [],
      },
    ]);

    expect(result.nodes).toEqual([
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        webUrl: 'https://pve.example.com:8006',
        node: 'pve1',
        status: 'online',
        cpu: 0.1,
        cpus: 8,
        memory: { used: 8 * GIB, total: 32 * GIB },
        disk: { used: 10 * GIB, total: 100 * GIB },
        uptime: 1000,
        entityRefs: ['resource:default/pve.example.com-8006-pve1'],
      },
      // An offline node has no figures instead of zeros.
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        webUrl: 'https://pve.example.com:8006',
        node: 'pve2',
        status: 'offline',
        entityRefs: [],
      },
      expect.objectContaining({
        connectionTitle: 'Office',
        instance: 'office.example.com:8006',
        node: 'office1',
        status: 'online',
        cpus: 4,
      }),
    ]);

    expect(result.guests).toEqual([
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        webUrl: 'https://pve.example.com:8006',
        type: 'vm',
        vmid: 100,
        name: 'web-01',
        node: 'pve1',
        status: 'running',
        template: false,
        tags: ['web', 'prod'],
        cpu: 0.25,
        cpus: 4,
        memory: { used: GIB, total: 4 * GIB },
        uptime: 3600,
        // Proxmox does not list it among the guests without a backup job.
        backupJob: true,
        // Ingested and hand-annotated, both listed.
        entityRefs: [
          'component:default/shop',
          'resource:default/pve.example.com-8006-100',
        ],
        ownerRefs: ['group:default/me'],
      },
      expect.objectContaining({
        instance: 'pve.example.com:8006',
        type: 'container',
        vmid: 201,
        name: 'dns',
        node: 'pve2',
        status: 'stopped',
        // A container reports the usage of its root disk.
        disk: { used: 2 * GIB, total: 8 * GIB },
        backupJob: false,
        // Two connections: the entity without an instance is not matched.
        entityRefs: [],
        ownerRefs: [],
      }),
      expect.objectContaining({
        instance: 'pve.example.com:8006',
        type: 'vm',
        vmid: 900,
        template: true,
        memory: { used: 0, total: 2 * GIB },
        entityRefs: [],
        ownerRefs: [],
      }),
      // The same guest id on another instance is a different guest.
      expect.objectContaining({
        connectionTitle: 'Office',
        instance: 'office.example.com:8006',
        type: 'container',
        vmid: 100,
        name: 'files',
        tags: ['prod'],
        entityRefs: [],
        ownerRefs: [],
      }),
    ]);
    // Storages: a shared one once with all its nodes, a local one per node.
    expect(result.storages).toEqual([
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        webUrl: 'https://pve.example.com:8006/#v1:0:=storage%2Fpve1%2Flocal',
        storage: 'local',
        nodes: ['pve1'],
        shared: false,
        type: 'dir',
        content: ['backup', 'iso', 'vztmpl'],
        status: 'available',
        usage: { used: 10 * GIB, total: 100 * GIB },
      },
      // Not available: no status and no sizes.
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        webUrl: 'https://pve.example.com:8006/#v1:0:=storage%2Fpve2%2Flocal',
        storage: 'local',
        nodes: ['pve2'],
        shared: false,
        content: [],
        status: 'unknown',
      },
      {
        connectionTitle: 'Homelab',
        instance: 'pve.example.com:8006',
        webUrl: 'https://pve.example.com:8006/#v1:0:=storage%2Fpve1%2Fnfs',
        storage: 'nfs',
        nodes: ['pve1', 'pve2'],
        shared: true,
        type: 'nfs',
        content: ['images'],
        status: 'available',
        usage: { used: 200 * GIB, total: 1024 * GIB },
      },
    ]);

    // A template is not expected in a backup job, and the office connection
    // could not say which guests are in one: neither is flagged.
    expect(result.guests[2]).not.toHaveProperty('backupJob');
    expect(result.guests[3]).not.toHaveProperty('backupJob');
    expect(result.catalogError).toBeUndefined();

    // Four reads per connection, and the node of the office, which the
    // cluster lists without figures, is asked for its own.
    expect(requests()).toHaveLength(9);
    expect(
      requests().filter(request => request.path.startsWith('/nodes/')),
    ).toEqual([expect.objectContaining({ path: '/nodes/office1/status' })]);
    expect(requests().every(request => request.method === 'GET')).toBe(true);
  });

  it('matches an entity without an instance when there is one connection, and copes with none', async () => {
    const single = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: homelabProxmox() },
      entities,
    });
    const result = await single.inventory.getInventory(credentials);
    expect(result.guests.find(guest => guest.vmid === 201)?.entityRefs).toEqual(
      ['component:default/legacy'],
    );

    const none = createInventory({ connections: [], proxmox: {} });
    await expect(none.inventory.getInventory(credentials)).resolves.toEqual({
      instances: [],
      nodes: [],
      storages: [],
      guests: [],
    });
  });

  it('reports a failing connection in its entry and still returns the others', async () => {
    const { inventory } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: {
        Homelab: homelabProxmox(),
        Office: FakeProxmox.create().on('GET', '/cluster/resources', {
          status: 401,
          raw: `invalid token value ${SECRET}`,
        }),
      },
      entities,
    });

    const result = await inventory.getInventory(credentials);

    expect(result.instances).toEqual([
      expect.objectContaining({ connectionTitle: 'Homelab', nodeCount: 2 }),
      {
        connectionTitle: 'Office',
        instance: 'office.example.com:8006',
        webUrl: 'https://office.example.com:8006',
        nodeCount: 0,
        onlineNodeCount: 0,
        vmCount: 0,
        containerCount: 0,
        entityRefs: [],
        error: {
          name: 'AuthenticationError',
          message: expect.stringContaining('"Office"'),
        },
      },
    ]);
    expect(result.nodes.map(node => node.node)).toEqual(['pve1', 'pve2']);
    expect(result.guests).toHaveLength(3);
    expect(JSON.stringify(result)).not.toContain(SECRET);

    // Not reachable at all.
    const unreachable = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: {
        Homelab: homelabProxmox(),
        Office: {
          fetch: async () => {
            throw new Error('connect ECONNREFUSED');
          },
          requests: [],
        } as unknown as FakeProxmox,
      },
    });
    const partial = await unreachable.inventory.getInventory(credentials);
    expect(partial.instances[1].error?.message).toMatch(
      /"Office" could not be reached/,
    );
    expect(partial.guests).toHaveLength(3);
  });

  it('returns the inventory without entity links when the catalog fails', async () => {
    const { inventory, catalog, logger } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: homelabProxmox() },
      entities,
    });
    jest
      .spyOn(catalog, 'getEntities')
      .mockRejectedValue(new Error('catalog is down'));

    const result = await inventory.getInventory(credentials);

    expect(result.guests).toHaveLength(3);
    expect(result.guests.every(guest => guest.entityRefs.length === 0)).toBe(
      true,
    );
    expect(result.catalogError).toMatch(/catalog is down/);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('catalog is down'),
    );
  });

  it('reads the details of a resource by instance, with its entities', async () => {
    const { inventory, catalog } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: homelabProxmox(), Office: officeProxmox() },
      entities,
    });
    const getEntities = jest.spyOn(catalog, 'getEntities');

    await expect(
      inventory.getDetails(
        { instance: 'pve.example.com:8006', kind: 'guest', vmid: 100 },
        credentials,
      ),
    ).resolves.toMatchObject({
      type: 'vm',
      vmid: 100,
      name: 'web-01',
      connectionTitle: 'Homelab',
      config: { cores: 4 },
      entityRefs: [
        'component:default/shop',
        'resource:default/pve.example.com-8006-100',
      ],
    });
    // The catalog is asked as the caller.
    expect(getEntities).toHaveBeenLastCalledWith(expect.anything(), {
      credentials,
    });

    await expect(
      inventory.getDetails(
        { instance: 'pve.example.com:8006', kind: 'node', node: 'pve1' },
        credentials,
      ),
    ).resolves.toMatchObject({
      type: 'node',
      node: 'pve1',
      guests: [
        expect.objectContaining({ vmid: 100 }),
        expect.objectContaining({ vmid: 900 }),
      ],
      entityRefs: ['resource:default/pve.example.com-8006-pve1'],
    });

    await expect(
      inventory.getDetails(
        { instance: 'office.example.com:8006', kind: 'instance' },
        credentials,
      ),
    ).resolves.toMatchObject({
      type: 'instance',
      connectionTitle: 'Office',
      version: '9.0.3',
      entityRefs: [],
    });

    await expect(
      inventory.getDetails(
        { instance: 'pve.example.com:8006', kind: 'guest', vmid: 555 },
        credentials,
      ),
    ).rejects.toMatchObject({
      name: 'NotFoundError',
      message: expect.stringMatching(/"Homelab".*555/),
    });
    await expect(
      inventory.getDetails(
        { instance: 'other.example.com:8006', kind: 'guest', vmid: 100 },
        credentials,
      ),
    ).rejects.toMatchObject({
      name: 'NotFoundError',
      message: expect.stringContaining('other.example.com:8006'),
    });
  });

  it('links guests to the entities that include them in a group', async () => {
    const { inventory } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: shopProxmox() },
      entities: [
        entity('Component', 'web', { 'proxmox.com/vmid': '101' }),
        entity('Component', 'pair', { 'proxmox.com/vmid': '101,102' }),
        entity('Component', 'shop', { 'proxmox.com/tag': 'shop' }),
        entity('System', 'production', { 'proxmox.com/pool': 'pool-prod' }),
      ],
    });

    const { guests } = await inventory.getInventory(credentials);
    expect(
      Object.fromEntries(guests.map(guest => [guest.vmid, guest.entityRefs])),
    ).toEqual({
      101: [
        'component:default/pair',
        'component:default/shop',
        'component:default/web',
        'system:default/production',
      ],
      102: [
        'component:default/pair',
        'component:default/shop',
        'system:default/production',
      ],
      201: ['component:default/shop'],
      300: [],
      // A template is not selected by its tag or pool.
      900: [],
    });

    // The page of a single guest names them too.
    const details = await inventory.getDetails(
      { instance: 'Homelab', kind: 'guest', vmid: 102 },
      credentials,
    );
    expect(details.entityRefs).toEqual([
      'component:default/pair',
      'component:default/shop',
      'system:default/production',
    ]);
  });

  it('shares what it read from Proxmox for a while, and decides per caller what to make of it', async () => {
    let now = 1_000_000;
    const { inventory, catalog, requests } = createInventory({
      connections: [HOMELAB, OFFICE],
      proxmox: { Homelab: homelabProxmox(), Office: officeProxmox() },
      entities: [
        entity('Resource', 'web-01', {
          'proxmox.com/instance': 'pve.example.com:8006',
          'proxmox.com/vmid': '100',
        }),
      ],
      cacheTtlMs: 10_000,
      now: () => now,
    });
    const asCaller = jest.spyOn(catalog, 'getEntities');

    const first = await inventory.getInventory(credentials);
    const once = requests().length;
    expect(once).toBeGreaterThan(0);

    // Within the time: Proxmox is not asked, the catalog is, as the caller.
    now += 9_999;
    const second = await inventory.getInventory(credentials);
    expect(requests()).toHaveLength(once);
    expect(asCaller).toHaveBeenCalledTimes(2);
    expect(second).toEqual(first);
    // What is kept is not what is handed out.
    for (const list of ['instances', 'nodes', 'storages', 'guests'] as const) {
      expect(second[list][0]).not.toBe(first[list][0]);
    }
    second.guests[0].name = 'changed by a caller';
    second.storages[0].storage = 'changed by a caller';
    expect(await inventory.getInventory(credentials)).toEqual(first);

    // After the time, on request, and when something is known to have
    // changed: asked again.
    now += 1;
    await inventory.getInventory(credentials);
    expect(requests()).toHaveLength(2 * once);
    await inventory.getInventory(credentials, { fresh: true });
    expect(requests()).toHaveLength(3 * once);
    await inventory.getInventory(credentials);
    expect(requests()).toHaveLength(3 * once);
    inventory.forget();
    // Callers that arrive during a read share it.
    await Promise.all([
      inventory.getInventory(credentials),
      inventory.getInventory(credentials),
      inventory.getInventoryWithEntities(credentials),
    ]);
    expect(requests()).toHaveLength(4 * once);

    // Nothing is kept unless a time is given.
    const plain = createInventory({
      connections: [OFFICE],
      proxmox: { Office: officeProxmox() },
    });
    await plain.inventory.getInventory(credentials);
    const each = plain.requests().length;
    await plain.inventory.getInventory(credentials);
    expect(plain.requests()).toHaveLength(2 * each);
  });

  it('does not keep the answer of an instance that could not be read', async () => {
    let attempts = 0;
    const flaky = FakeProxmox.create()
      .on('GET', '/cluster/resources', () => {
        attempts += 1;
        return attempts === 1
          ? { status: 500, raw: 'the cluster is not ready' }
          : { data: [{ type: 'node', node: 'office1', status: 'online' }] };
      })
      .on('GET', '/version', { data: { version: '8.4.1' } });
    const { inventory } = createInventory({
      connections: [OFFICE],
      proxmox: { Office: flaky },
      cacheTtlMs: 10_000,
      now: () => 0,
    });

    const failed = await inventory.getInventory(credentials);
    expect(failed.instances[0].error).toBeDefined();
    expect(failed.nodes).toEqual([]);

    // The very next caller asks again, and that answer is kept.
    const read = await inventory.getInventory(credentials);
    expect(read.instances[0].error).toBeUndefined();
    expect(read.nodes.map(node => node.node)).toEqual(['office1']);
    await inventory.getInventory(credentials);
    expect(attempts).toBe(2);
  });

  it('says who owns a guest: the owners of the entities that refer to it', async () => {
    const owned = (
      kind: string,
      name: string,
      annotations: Record<string, string>,
      more: object,
    ) => ({
      ...entity(kind, name, annotations),
      ...more,
    });
    const { inventory } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: homelabProxmox() },
      entities: [
        // What the catalog resolved wins over what the entity says.
        owned(
          'Resource',
          'web-01',
          { 'proxmox.com/vmid': '100' },
          {
            spec: { owner: 'someone-else' },
            relations: [
              { type: 'ownedBy', targetRef: 'group:default/ops' },
              { type: 'dependsOn', targetRef: 'resource:default/db' },
            ],
          },
        ),
        // A group of guests: every member is owned by its owner too.
        owned(
          'Component',
          'shop',
          { 'proxmox.com/tag': 'prod' },
          { spec: { owner: 'shop' } },
        ),
        owned(
          'Component',
          'dns',
          { 'proxmox.com/vmid': '201' },
          { spec: { owner: 'user:jane' } },
        ),
      ] as any,
    });

    const result = await inventory.getInventory(credentials);
    const owners = Object.fromEntries(
      result.guests.map(guest => [guest.vmid, guest.ownerRefs]),
    );

    expect(owners).toEqual({
      100: ['group:default/ops', 'group:default/shop'],
      201: ['user:default/jane'],
      // No entity refers to the template.
      900: [],
    });
  });

  it('asks a node the cluster says nothing about for its own figures', async () => {
    const proxmox = FakeProxmox.create()
      .on('GET', '/cluster/resources', {
        data: [
          // As a token sees it that may not see the node in the cluster.
          { type: 'node', node: 'pve1' },
          { type: 'node', node: 'pve2', status: 'unknown' },
          { type: 'node', node: 'pve3', status: 'offline' },
          {
            type: 'node',
            node: 'pve4',
            status: 'online',
            cpu: 0.5,
            maxcpu: 4,
            mem: GIB,
            maxmem: 4 * GIB,
          },
        ],
      })
      .on('GET', '/version', { data: { version: '8.4.1' } })
      .on('GET', '/nodes/pve1/status', {
        data: {
          cpu: 0.25,
          uptime: 3600,
          cpuinfo: { cpus: 8 },
          memory: { used: 2 * GIB, total: 8 * GIB },
          rootfs: { used: 10 * GIB, total: 40 * GIB },
        },
      })
      .on('GET', '/nodes/pve2/status', {
        status: 403,
        raw: 'Permission check failed',
      });
    const { inventory } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: proxmox },
    });

    const result = await inventory.getInventory(mockCredentials.user());

    expect(result.nodes).toEqual([
      expect.objectContaining({
        node: 'pve1',
        // The cluster does not say, but the node answered.
        status: 'online',
        cpu: 0.25,
        cpus: 8,
        memory: { used: 2 * GIB, total: 8 * GIB },
        disk: { used: 10 * GIB, total: 40 * GIB },
        uptime: 3600,
      }),
      // It would not say either: it stays as the cluster reported it.
      expect.objectContaining({ node: 'pve2', status: 'unknown' }),
      expect.objectContaining({ node: 'pve3', status: 'offline' }),
      expect.objectContaining({ node: 'pve4', cpu: 0.5, cpus: 4 }),
    ]);
    expect(result.nodes[1].cpu).toBeUndefined();
    // The instance adds up what its nodes report, the asked one included.
    expect(result.instances[0]).toMatchObject({
      nodeCount: 4,
      onlineNodeCount: 2,
      cpus: 12,
      memory: { used: 3 * GIB, total: 12 * GIB },
    });
    expect(result.instances[0].error).toBeUndefined();
    // Neither the offline node nor the one with figures is asked.
    expect(
      proxmox.requests
        .map(request => request.path)
        .filter(path => path.endsWith('/status') && path !== '/cluster/status')
        .sort(),
    ).toEqual(['/nodes/pve1/status', '/nodes/pve2/status']);
  });

  it('lists a shared storage once, and says when not every node can reach it', async () => {
    const { details } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: homelabProxmox() },
    });
    const { connection } = await details.connect('pve.example.com:8006');
    const storage = (node: string, values: object) => ({
      type: 'storage',
      storage: 'ceph',
      shared: 1,
      node,
      ...values,
    });

    const [ceph, ...rest] = storagesOf(connection, [
      // The node that cannot reach it comes first and has no sizes.
      storage('pve3', { status: 'unknown' }),
      storage('pve1', {
        status: 'available',
        plugintype: 'rbd',
        content: 'rootdir, images',
        disk: GIB,
        maxdisk: 4 * GIB,
      }),
      storage('pve2', { status: 'available', disk: GIB, maxdisk: 4 * GIB }),
      // Not storages, or not usable as such.
      { type: 'node', node: 'pve1' },
      { type: 'storage', storage: 'orphan' },
    ]);
    expect(rest).toEqual([]);
    expect(ceph).toMatchObject({
      storage: 'ceph',
      nodes: ['pve1', 'pve2', 'pve3'],
      shared: true,
      status: 'partly available',
      // From the first node that reports sizes.
      usage: { used: GIB, total: 4 * GIB },
    });
    expect(storagesOf(connection, [])).toEqual([]);
  });
});
