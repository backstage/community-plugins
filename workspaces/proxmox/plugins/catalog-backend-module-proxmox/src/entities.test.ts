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
  entitySchemaValidator,
  FieldFormatEntityPolicy,
  resourceEntityV1alpha1Validator,
} from '@backstage/catalog-model';
import {
  guestsToDescribe,
  ownerFromDescription,
  proxmoxEntities,
  ProxmoxEntityOptions,
  ProxmoxResource,
} from './entities';

const connection = {
  title: 'Homelab',
  baseUrl: 'https://pve.example.com:8006',
};

const inventory: ProxmoxResource[] = [
  { type: 'node', node: 'pve1' },
  { type: 'node', node: 'pve2' },
  { type: 'qemu', vmid: 100, name: 'web-01', node: 'pve1' },
  { type: 'qemu', vmid: 900, name: 'debian-12', node: 'pve1', template: 1 },
  { type: 'lxc', vmid: 201, name: 'dns', node: 'pve2' },
  { type: 'storage', node: 'pve1' },
  { type: 'sdn', node: 'pve1' },
];

const all = { instances: true, nodes: true, vms: true, containers: true };
const none = { instances: false, nodes: false, vms: false, containers: false };

function map(
  options: Partial<ProxmoxEntityOptions>,
  resources: ProxmoxResource[] = inventory,
  from: { title: string; baseUrl: string } = connection,
) {
  return proxmoxEntities({
    connection: from,
    resources,
    options: { ...none, owner: 'unknown', ...options },
  });
}

function byName(entities: ReturnType<typeof map>, name: string) {
  const entity = entities.find(e => e.metadata.name === name);
  if (!entity) {
    throw new Error(`no entity named ${name}`);
  }
  return entity;
}

describe('proxmoxEntities', () => {
  it('represents every object as a Resource that identifies its origin', () => {
    const entities = map(all);

    expect(entities.map(e => [e.metadata.name, e.spec.type])).toEqual([
      ['pve.example.com-8006', 'proxmox-instance'],
      ['pve.example.com-8006-100', 'proxmox-vm'],
      ['pve.example.com-8006-201', 'proxmox-container'],
      ['pve.example.com-8006-900', 'proxmox-vm'],
      ['pve.example.com-8006-pve1', 'proxmox-node'],
      ['pve.example.com-8006-pve2', 'proxmox-node'],
    ]);

    expect(byName(entities, 'pve.example.com-8006')).toEqual({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Resource',
      metadata: {
        name: 'pve.example.com-8006',
        title: 'Homelab',
        annotations: {
          'backstage.io/managed-by-location':
            'url:https://pve.example.com:8006',
          'backstage.io/managed-by-origin-location':
            'url:https://pve.example.com:8006',
          'proxmox.com/instance': 'pve.example.com:8006',
        },
        links: [{ title: 'Proxmox VE', url: 'https://pve.example.com:8006' }],
      },
      spec: { type: 'proxmox-instance', owner: 'unknown' },
    });

    const node = byName(entities, 'pve.example.com-8006-pve1');
    expect(node.metadata.title).toBe('pve1');
    expect(node.metadata.annotations).toMatchObject({
      'proxmox.com/instance': 'pve.example.com:8006',
      'proxmox.com/node': 'pve1',
    });
    expect(node.metadata.annotations).not.toHaveProperty('proxmox.com/vmid');
    expect(node.metadata.links).toEqual([
      {
        title: 'Proxmox VE',
        url: 'https://pve.example.com:8006/#v1:0:=node%2Fpve1',
      },
    ]);

    const vm = byName(entities, 'pve.example.com-8006-100');
    expect(vm.metadata.title).toBe('web-01');
    expect(vm.metadata.links?.[0].url).toBe(
      'https://pve.example.com:8006/#v1:0:=qemu%2F100',
    );

    const container = byName(entities, 'pve.example.com-8006-201');
    expect(container.metadata.title).toBe('dns');
    expect(container.metadata.annotations).toMatchObject({
      'backstage.io/managed-by-location': 'url:https://pve.example.com:8006',
      'proxmox.com/instance': 'pve.example.com:8006',
      'proxmox.com/node': 'pve2',
      'proxmox.com/vmid': '201',
    });
    expect(container.metadata.links?.[0].url).toBe(
      'https://pve.example.com:8006/#v1:0:=lxc%2F201',
    );

    // Templates are ingested like any other guest, and tagged.
    expect(byName(entities, 'pve.example.com-8006-900').metadata.tags).toEqual([
      'template',
    ]);
    expect(vm.metadata).not.toHaveProperty('tags');
  });

  it('emits only the enabled types', () => {
    const types = (options: Partial<ProxmoxEntityOptions>) => [
      ...new Set(map(options).map(e => e.spec.type)),
    ];

    expect(map({})).toEqual([]);
    expect(types({ vms: true })).toEqual(['proxmox-vm']);
    expect(types({ containers: true })).toEqual(['proxmox-container']);
    expect(types({ nodes: true })).toEqual(['proxmox-node']);
    expect(types({ instances: true })).toEqual(['proxmox-instance']);
    expect(types({ ...all, containers: false })).toEqual([
      'proxmox-instance',
      'proxmox-vm',
      'proxmox-node',
    ]);
  });

  it('ingests only the guests that carry one of the listed tags', () => {
    const resources: ProxmoxResource[] = [
      { type: 'node', node: 'pve1' },
      { type: 'qemu', vmid: 101, node: 'pve1', tags: 'web;dev' },
      { type: 'qemu', vmid: 102, node: 'pve1', tags: 'db;Prod' },
      { type: 'qemu', vmid: 103, node: 'pve1' },
      { type: 'qemu', vmid: 900, node: 'pve1', template: 1 },
      { type: 'lxc', vmid: 201, node: 'pve1', tags: 'cache;dev' },
      { type: 'lxc', vmid: 202, node: 'pve1', tags: 'proxy;prod' },
    ];
    const ids = (options: Partial<ProxmoxEntityOptions>) =>
      map(options, resources).map(
        e => e.metadata.annotations?.['proxmox.com/vmid'] ?? e.spec.type,
      );

    // One overlapping tag is enough, and the comparison ignores case.
    expect(ids({ vms: ['prod'] })).toEqual(['102']);
    expect(ids({ vms: ['PROD', 'web', 'unused'] })).toEqual(['101', '102']);
    expect(ids({ vms: ['nope'] })).toEqual([]);
    expect(ids({ vms: ['template'] })).toEqual(['900']);

    // Each type has its own selection; true still means everything.
    expect(ids({ vms: ['dev'], containers: ['prod'] })).toEqual(['101', '202']);
    expect(ids({ vms: true, containers: ['dev'] })).toEqual([
      '101',
      '102',
      '103',
      '201',
      '900',
    ]);
    expect(ids({ vms: false, containers: ['dev', 'prod'] })).toEqual([
      '201',
      '202',
    ]);

    // Instances and nodes are not affected by the tags of the guests.
    const filtered = map(
      { ...all, vms: ['prod'], containers: ['nope'] },
      resources,
    );
    expect(filtered.map(e => e.spec.type)).toEqual([
      'proxmox-instance',
      'proxmox-vm',
      'proxmox-node',
    ]);
    expect(byName(filtered, 'pve.example.com-8006-102').spec.dependsOn).toEqual(
      ['resource:default/pve.example.com-8006-pve1'],
    );
  });

  it.each([
    [
      'every type is enabled',
      all,
      'resource:default/pve.example.com-8006-pve1',
      'resource:default/pve.example.com-8006',
    ],
    [
      'nodes are disabled',
      { ...all, nodes: false },
      'resource:default/pve.example.com-8006',
      undefined,
    ],
    [
      'instances are disabled',
      { ...all, instances: false },
      'resource:default/pve.example.com-8006-pve1',
      undefined,
    ],
    ['only guests are enabled', { vms: true }, undefined, undefined],
  ])(
    'relates entities to their enabled parent when %s',
    (_, options, vmParent, nodeParent) => {
      const entities = map(options);

      const vm = byName(entities, 'pve.example.com-8006-100');
      expect(vm.spec.dependsOn).toEqual(vmParent ? [vmParent] : undefined);

      const node = entities.find(e => e.spec.type === 'proxmox-node');
      expect(node?.spec.dependsOn).toEqual(
        nodeParent ? [nodeParent] : undefined,
      );
      expect(
        entities.find(e => e.spec.type === 'proxmox-instance')?.spec.dependsOn,
      ).toBeUndefined();
    },
  );

  it('keeps names unique across instances and stable across renames and migrations', () => {
    const other = { title: 'Other', baseUrl: 'https://10.0.0.2:8006/' };
    const [first] = map({ vms: true }, [
      { type: 'qemu', vmid: 100, name: 'web-01', node: 'pve1' },
    ]);
    const [second] = map(
      { vms: true },
      [{ type: 'qemu', vmid: 100, name: 'web-01', node: 'pve1' }],
      other,
    );
    expect(first.metadata.name).toBe('pve.example.com-8006-100');
    expect(second.metadata.name).toBe('10.0.0.2-8006-100');
    expect(second.metadata.links?.[0].url).toBe(
      'https://10.0.0.2:8006/#v1:0:=qemu%2F100',
    );

    const [moved] = map({ vms: true, nodes: true }, [
      { type: 'qemu', vmid: 100, name: 'web-renamed', node: 'pve2' },
    ]);
    expect(moved.metadata.name).toBe(first.metadata.name);
    expect(moved.metadata.title).toBe('web-renamed');
    expect(moved.metadata.annotations?.['proxmox.com/node']).toBe('pve2');
    expect(moved.spec.dependsOn).toEqual([
      'resource:default/pve.example.com-8006-pve2',
    ]);

    // Guests without a name still get a title.
    expect(
      map({ vms: true, containers: true }, [
        { type: 'qemu', vmid: 7 },
        { type: 'lxc', vmid: 8 },
      ]).map(e => e.metadata.title),
    ).toEqual(['VM 7', 'CT 8']);
  });

  it('shortens a name that would be too long to a valid, unique and stable one', () => {
    const long = {
      title: 'Long',
      baseUrl: `https://${'proxmox-cluster.'.repeat(4)}example.com:8006`,
    };
    const resources = [
      { type: 'qemu', vmid: 100 },
      { type: 'qemu', vmid: 101 },
    ];
    const names = map({ ...all }, resources, long).map(e => e.metadata.name);

    expect(new Set(names).size).toBe(3);
    for (const name of names) {
      expect(name.length).toBeLessThanOrEqual(63);
      expect(name).toMatch(/^[a-z0-9]+([-_.][a-z0-9]+)*-[0-9a-f]{8}$/);
    }
    expect(map({ ...all }, resources, long).map(e => e.metadata.name)).toEqual(
      names,
    );
  });

  it('sets the configured owner on every entity', () => {
    const entities = map({ ...all, owner: 'group:default/infrastructure' });

    expect(entities).toHaveLength(6);
    expect(new Set(entities.map(e => e.spec.owner))).toEqual(
      new Set(['group:default/infrastructure']),
    );
  });

  it('takes the owner of a guest from its tag, its description or its pool, in this order', () => {
    const ownership = {
      tagPrefix: 'owner-',
      description: true,
      pools: { 'pool-dev': 'group:default/dev-team' },
    };
    const resources: ProxmoxResource[] = [
      { type: 'node', node: 'pve1', tags: 'owner-nobody' },
      // Everything says something else; the tag decides.
      {
        type: 'qemu',
        vmid: 101,
        node: 'pve1',
        tags: 'web;Owner-Team-A',
        pool: 'pool-dev',
      },
      { type: 'qemu', vmid: 102, node: 'pve1', tags: 'db', pool: 'pool-dev' },
      { type: 'lxc', vmid: 103, node: 'pve1', pool: 'pool-dev' },
      { type: 'lxc', vmid: 104, node: 'pve1', pool: 'elsewhere' },
      // Two owner tags: the first by name. A bare prefix is no owner.
      {
        type: 'qemu',
        vmid: 105,
        node: 'pve1',
        tags: 'owner-zeta;owner-;owner-alpha',
      },
      { type: 'qemu', vmid: 106, node: 'pve1' },
    ];
    const descriptions = new Map([
      [101, 'owned by group:default/ignored'],
      [
        102,
        'Component checkout, owned by group:default/team-b. Requested through Backstage by user:default/jane.',
      ],
      // Says nothing about an owner.
      [103, 'The cache of the shop.'],
      [106, 'Owner: User:default/Jane'],
    ]);
    const owners = (options: Partial<ProxmoxEntityOptions>) =>
      Object.fromEntries(
        proxmoxEntities({
          connection,
          resources,
          options: { ...none, owner: 'group:default/infra', ...options },
          descriptions,
        }).map(e => [
          e.metadata.annotations?.['proxmox.com/vmid'] ?? e.spec.type,
          e.spec.owner,
        ]),
      );

    expect(owners({ ...all, ownership })).toEqual({
      'proxmox-instance': 'group:default/infra',
      'proxmox-node': 'group:default/infra',
      '101': 'group:default/team-a',
      '102': 'group:default/team-b',
      '103': 'group:default/dev-team',
      '104': 'group:default/infra',
      '105': 'group:default/alpha',
      '106': 'user:default/jane',
    });
    // Each source only when it is configured.
    expect(
      owners({ ...all, ownership: { ...ownership, description: false } }),
    ).toMatchObject({
      '102': 'group:default/dev-team',
      '106': 'group:default/infra',
    });
    expect(new Set(Object.values(owners({ ...all })))).toEqual(
      new Set(['group:default/infra']),
    );

    // Only guests that are ingested and that no tag decides are read.
    expect(
      guestsToDescribe(resources, {
        ...none,
        vms: true,
        owner: 'x',
        ownership,
      }),
    ).toEqual([
      { type: 'qemu', node: 'pve1', vmid: 102 },
      { type: 'qemu', node: 'pve1', vmid: 106 },
    ]);
    expect(guestsToDescribe(resources, { ...all, owner: 'x' })).toEqual([]);
  });

  it('reads an owner from a description only when it names a group or a user', () => {
    const cases: Array<[string | undefined, string | undefined]> = [
      ['owned by group:default/team-a.', 'group:default/team-a'],
      ['Owned by team-a', 'group:default/team-a'],
      ['owner: platform/sre', 'group:platform/sre'],
      ['OWNER=user:jane', 'user:default/jane'],
      ['First line\nowner: team-b\nlast line', 'group:default/team-b'],
      // Not owners, and not statements about owners.
      ['owned by component:default/shop', undefined],
      ['The owners are unknown', undefined],
      ['homeowner: bob', undefined],
      ['owner:', undefined],
      ['', undefined],
      [undefined, undefined],
    ];
    for (const [description, owner] of cases) {
      expect([description, ownerFromDescription(description)]).toEqual([
        description,
        owner,
      ]);
    }
  });

  it('turns Proxmox tags into valid catalog tags and drops the rest', () => {
    const tags = (value: string, template?: number) =>
      map({ vms: true }, [{ type: 'qemu', vmid: 1, tags: value, template }])[0]
        .metadata.tags;

    expect(tags('Production;web')).toEqual(['production', 'web']);
    expect(tags('web,Web db')).toEqual(['db', 'web']);
    expect(tags('team_a;my.app;c++')).toEqual(['c++', 'my-app', 'team-a']);
    expect(tags(`___;${'x'.repeat(64)};ok`)).toEqual(['ok']);
    expect(tags('b;a', 1)).toEqual(['a', 'b', 'template']);
    expect(tags('')).toBeUndefined();
  });

  it('produces entities the catalog accepts', async () => {
    const validate = entitySchemaValidator();
    const policy = new FieldFormatEntityPolicy();
    const entities = [
      ...map(all, [
        ...inventory,
        { type: 'qemu', vmid: 5, name: 'Odd name!', tags: 'A_b;c.d;;-' },
        { type: 'node', node: 'node_with.odd--name' },
      ]),
      ...map(all, inventory, {
        title: 'IPv6',
        baseUrl: 'https://[fd00::1]:8006',
      }),
      ...map(all, inventory, {
        title: 'Long',
        baseUrl: `https://${'proxmox-cluster.'.repeat(4)}example.com:8006`,
      }),
    ];

    expect(entities.length).toBeGreaterThan(18);
    for (const entity of entities) {
      expect(() => validate(entity)).not.toThrow();
      await expect(policy.enforce(entity)).resolves.toBeDefined();
      await expect(resourceEntityV1alpha1Validator.check(entity)).resolves.toBe(
        true,
      );
    }
  });

  it('is deterministic and ignores state and usage', () => {
    const withState = (
      resources: ProxmoxResource[],
      state: object,
    ): ProxmoxResource[] => resources.map(r => ({ ...r, ...state }));

    const first = map(
      all,
      withState(inventory, { status: 'running', cpu: 0.1, mem: 1024 }),
    );
    const second = map(
      all,
      withState([...inventory].reverse(), {
        status: 'stopped',
        cpu: 0.9,
        mem: 4096,
        uptime: 12345,
      }),
    );

    expect(second).toEqual(first);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });
});
