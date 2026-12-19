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
import {
  DefaultProxmoxConnectionsService,
  ProxmoxClient,
  resolveProxmoxConnections,
} from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { createInventory, shopProxmox } from './__testUtils__/inventory';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';

const SECRET = 'very-secret-token';
const GIB = 1024 ** 3;

const INSTANCE = 'proxmox.com/instance';
const NODE = 'proxmox.com/node';
const VMID = 'proxmox.com/vmid';
const TAG = 'proxmox.com/tag';
const POOL = 'proxmox.com/pool';

const connection = (title: string, host: string) => ({
  type: 'proxmox',
  title,
  baseUrl: `https://${host}`,
  auth: [{ method: 'token', tokenId: 'root@pam!t', secret: SECRET }],
});

const HOMELAB = connection('Homelab', 'pve.example.com:8006');

const inventory = [
  {
    type: 'node',
    node: 'pve1',
    status: 'online',
    cpu: 0.1,
    maxcpu: 8,
    mem: 8 * GIB,
    maxmem: 32 * GIB,
    uptime: 1000,
  },
  { type: 'node', node: 'pve2', status: 'offline', cpu: 0, maxcpu: 0 },
  {
    type: 'qemu',
    vmid: 100,
    name: 'web-01',
    node: 'pve1',
    status: 'running',
    tags: 'web;prod',
  },
  { type: 'qemu', vmid: 900, name: 'debian', node: 'pve1', template: 1 },
  { type: 'lxc', vmid: 201, name: 'dns', node: 'pve2', status: 'stopped' },
  { type: 'storage', node: 'pve1', storage: 'local' },
];

function setup(proxmox: FakeProxmox, connections: object[] = [HOMELAB]) {
  const createClient = jest.fn(options =>
    ProxmoxClient.create({ ...options, fetchApi: proxmox.fetch }),
  );
  const service = new ProxmoxDetailsService({
    connections: DefaultProxmoxConnectionsService.create(
      resolveProxmoxConnections({
        config: mockServices.rootConfig({ data: { connections } }),
        pluginId: 'proxmox',
      }),
    ),
    logger: mockServices.logger.mock(),
    createClient,
  });
  return { service, createClient };
}

function fakeProxmox() {
  return FakeProxmox.create()
    .on('GET', '/cluster/resources', request => ({
      data:
        request.query.get('type') === 'vm'
          ? inventory.filter(r => r.type === 'qemu' || r.type === 'lxc')
          : inventory,
    }))
    .on('GET', '/nodes/pve1/qemu/100/status/current', {
      data: {
        status: 'running',
        name: 'web-01',
        cpu: 0.25,
        cpus: 4,
        mem: GIB,
        maxmem: 4 * GIB,
        disk: 0,
        maxdisk: 32 * GIB,
        netin: 10,
        netout: 20,
        diskread: 30,
        diskwrite: 40,
        uptime: 3600,
        lock: 'backup',
        ha: { managed: 1, state: 'started' },
      },
    })
    .on('GET', '/nodes/pve1/qemu/100/config', {
      data: {
        name: 'web-01',
        cores: 4,
        memory: '4096',
        scsi0: 'local-lvm:vm-100-disk-0,size=32G',
        net0: 'virtio=BC:24:11:44:BF:F0,bridge=vmbr0',
        digest: 'abc',
        nested: { ignored: true },
      },
    })
    .on('GET', '/nodes/pve2/lxc/201/status/current', {
      data: {
        status: 'stopped',
        cpus: 1,
        mem: 0,
        maxmem: GIB,
        swap: 0,
        maxswap: 0,
        ha: { managed: 0 },
      },
    })
    .on('GET', '/nodes/pve2/lxc/201/config', {
      data: { hostname: 'dns', rootfs: 'local:201/vm-201-disk-0.raw,size=4G' },
    })
    .on('GET', '/nodes/pve1/qemu/900/status/current', {
      data: { status: 'stopped' },
    })
    .on('GET', '/nodes/pve1/qemu/900/config', { data: { template: 1 } })
    .on('GET', '/nodes/pve1/status', {
      data: {
        cpu: 0.5,
        uptime: 86400,
        pveversion: 'pve-manager/8.4.1/abc',
        kversion: 'Linux 6.8.12-1-pve #1 SMP',
        'current-kernel': { release: '6.8.12-1-pve' },
        cpuinfo: { cpus: 16, model: 'AMD EPYC', sockets: 2 },
        memory: { used: 16 * GIB, total: 64 * GIB },
        swap: { used: 0, total: 8 * GIB },
        rootfs: { used: 10 * GIB, total: 100 * GIB },
        loadavg: ['0.50', '0.25', '0.10'],
      },
    })
    .on('GET', '/version', { data: { version: '8.4.1', release: '8.4' } })
    .on('GET', '/cluster/status', {
      data: [
        { type: 'cluster', name: 'lab' },
        { type: 'node', name: 'pve1' },
      ],
    });
}

describe('ProxmoxDetailsService', () => {
  it('reads a running virtual machine with its usage and complete configuration', async () => {
    const proxmox = fakeProxmox();
    const { service } = setup(proxmox);

    // The annotated node is stale on purpose: the inventory decides.
    await expect(
      service.getDetails({
        [INSTANCE]: 'pve.example.com:8006',
        [NODE]: 'pve9',
        [VMID]: '100',
      }),
    ).resolves.toEqual({
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      webUrl: 'https://pve.example.com:8006/#v1:0:=qemu%2F100',
      consoleUrl:
        'https://pve.example.com:8006/?console=kvm&novnc=1&vmid=100&vmname=web-01&node=pve1&resize=off&cmd=',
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
      swap: undefined,
      disk: { used: 0, total: 32 * GIB },
      netIn: 10,
      netOut: 20,
      diskRead: 30,
      diskWrite: 40,
      uptime: 3600,
      lock: 'backup',
      haState: 'started',
      config: {
        name: 'web-01',
        cores: 4,
        memory: '4096',
        scsi0: 'local-lvm:vm-100-disk-0,size=32G',
        net0: 'virtio=BC:24:11:44:BF:F0,bridge=vmbr0',
        digest: 'abc',
      },
    });

    // Only reads, and the inventory lookup is limited to guests.
    expect(proxmox.requests.map(r => r.method)).toEqual(['GET', 'GET', 'GET']);
    expect(proxmox.requests[0].query.get('type')).toBe('vm');
  });

  it('reads a stopped container and a template, selected by title or by the only connection', async () => {
    const { service, createClient } = setup(fakeProxmox());

    await expect(
      service.getDetails({ [INSTANCE]: 'homelab', [VMID]: '201' }),
    ).resolves.toMatchObject({
      type: 'container',
      vmid: 201,
      name: 'dns',
      node: 'pve2',
      status: 'stopped',
      template: false,
      tags: [],
      cpus: 1,
      memory: { used: 0, total: GIB },
      haState: undefined,
      webUrl: 'https://pve.example.com:8006/#v1:0:=lxc%2F201',
      config: {
        hostname: 'dns',
        rootfs: 'local:201/vm-201-disk-0.raw,size=4G',
      },
    });

    // No instance annotation: the single connection is used.
    await expect(service.getDetails({ [VMID]: '900' })).resolves.toMatchObject({
      type: 'vm',
      vmid: 900,
      template: true,
      status: 'stopped',
    });

    // The client of a connection is created once and reused.
    expect(createClient).toHaveBeenCalledTimes(1);
  });

  it('takes a node the cluster knows nothing about as online when it answers', async () => {
    const silent = (answer: object) =>
      FakeProxmox.create()
        .on('GET', '/cluster/resources', {
          data: [{ type: 'node', node: 'pve' }],
        })
        .on('GET', '/nodes/pve/status', answer);

    await expect(
      setup(
        silent({ data: { cpu: 0.25, uptime: 60, cpuinfo: { cpus: 8 } } }),
      ).service.getDetails({ [NODE]: 'pve' }),
    ).resolves.toMatchObject({
      status: 'online',
      cpu: 0.25,
      cpus: 8,
      uptime: 60,
    });
    // It does not answer either: that is all there is to say, not an error.
    const quiet = await setup(
      silent({ status: 403, raw: 'Permission check failed' }),
    ).service.getDetails({ [NODE]: 'pve' });
    expect(quiet).toMatchObject({ node: 'pve', status: 'unknown' });
    expect((quiet as { cpu?: number }).cpu).toBeUndefined();
  });

  it('reads an online node with its guests, and an offline node without figures', async () => {
    const proxmox = fakeProxmox();
    const { service } = setup(proxmox);

    await expect(service.getDetails({ [NODE]: 'pve1' })).resolves.toEqual({
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      webUrl: 'https://pve.example.com:8006/#v1:0:=node%2Fpve1',
      consoleUrl:
        'https://pve.example.com:8006/?console=shell&xtermjs=1&node=pve1&resize=off&cmd=',
      type: 'node',
      node: 'pve1',
      status: 'online',
      cpu: 0.5,
      cpus: 16,
      memory: { used: 16 * GIB, total: 64 * GIB },
      uptime: 86400,
      pveVersion: 'pve-manager/8.4.1/abc',
      kernelVersion: '6.8.12-1-pve',
      cpuModel: 'AMD EPYC',
      cpuSockets: 2,
      swap: { used: 0, total: 8 * GIB },
      rootFs: { used: 10 * GIB, total: 100 * GIB },
      loadAverage: [0.5, 0.25, 0.1],
      guests: [
        {
          type: 'vm',
          vmid: 100,
          name: 'web-01',
          node: 'pve1',
          status: 'running',
          template: false,
          tags: ['web', 'prod'],
        },
        {
          type: 'vm',
          vmid: 900,
          name: 'debian',
          node: 'pve1',
          status: 'unknown',
          template: true,
          tags: [],
        },
      ],
    });

    const offline = await service.getDetails({ [NODE]: 'pve2' });
    expect(offline).toMatchObject({
      type: 'node',
      node: 'pve2',
      status: 'offline',
      guests: [expect.objectContaining({ vmid: 201, type: 'container' })],
    });
    expect(offline).not.toHaveProperty('cpu', expect.anything());
    expect(offline).not.toHaveProperty('memory', expect.anything());
    expect(offline).not.toHaveProperty('uptime', expect.anything());
    expect(proxmox.requestsFor('GET', '/nodes/pve2/status')).toHaveLength(0);
  });

  it('reads a cluster and a standalone instance', async () => {
    const { service } = setup(fakeProxmox());

    await expect(
      service.getDetails({ [INSTANCE]: 'pve.example.com:8006' }),
    ).resolves.toEqual({
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      webUrl: 'https://pve.example.com:8006',
      type: 'instance',
      version: '8.4.1',
      clusterName: 'lab',
      nodes: [
        {
          node: 'pve1',
          status: 'online',
          cpu: 0.1,
          cpus: 8,
          memory: { used: 8 * GIB, total: 32 * GIB },
          uptime: 1000,
        },
        { node: 'pve2', status: 'offline' },
      ],
      vmCount: 2,
      containerCount: 1,
    });

    // A standalone node has no cluster entry, and the credentials may not
    // even be allowed to read the cluster status.
    const standalone = setup(
      fakeProxmox()
        .on('GET', '/cluster/status', {
          status: 403,
          raw: 'Permission check failed',
        })
        .on('GET', '/cluster/resources', { data: [inventory[0]] }),
    );
    await expect(
      standalone.service.getDetails({ [INSTANCE]: 'Homelab' }),
    ).resolves.toMatchObject({
      type: 'instance',
      version: '8.4.1',
      clusterName: undefined,
      nodes: [expect.objectContaining({ node: 'pve1' })],
      vmCount: 0,
      containerCount: 0,
    });
  });

  it('explains which object or connection could not be found', async () => {
    const proxmox = fakeProxmox();
    const { service } = setup(proxmox);

    await expect(service.getDetails({ [VMID]: '555' })).rejects.toMatchObject({
      name: 'NotFoundError',
      message:
        'Proxmox connection "Homelab" has no virtual machine or container with the id 555',
    });
    await expect(service.getDetails({ [NODE]: 'nope' })).rejects.toMatchObject({
      name: 'NotFoundError',
      message: 'Proxmox connection "Homelab" has no node named "nope"',
    });
    await expect(
      service.getDetails({
        [INSTANCE]: 'other.example.com:8006',
        [VMID]: '100',
      }),
    ).rejects.toMatchObject({
      name: 'NotFoundError',
      message: expect.stringMatching(
        /"proxmox.com\/instance" annotation.*other\.example\.com:8006/,
      ),
    });

    const several = setup(proxmox, [
      HOMELAB,
      connection('Office', 'office.example.com:8006'),
    ]);
    await expect(
      several.service.getDetails({ [VMID]: '100' }),
    ).rejects.toMatchObject({
      name: 'InputError',
      message: expect.stringMatching(
        /"Homelab", "Office".*"proxmox.com\/instance" annotation/,
      ),
    });
    await expect(
      several.service.getDetails({ [INSTANCE]: 'Homelab', [VMID]: '100' }),
    ).resolves.toMatchObject({ vmid: 100, connectionTitle: 'Homelab' });
  });

  it('reports Proxmox failures with the connection and without secrets', async () => {
    const rejected = setup(
      FakeProxmox.create().on('GET', '/cluster/resources', {
        status: 401,
        raw: `invalid token value ${SECRET}`,
      }),
    );
    const error = await rejected.service
      .getDetails({ [VMID]: '100' })
      .catch(e => e);
    expect(error.name).toBe('AuthenticationError');
    expect(error.message).toContain('"Homelab"');
    expect(error.message).not.toContain(SECRET);

    const forbidden = setup(
      fakeProxmox().on('GET', '/nodes/pve1/qemu/100/config', {
        status: 403,
        raw: 'Permission check failed (/vms/100, VM.Audit)',
      }),
    );
    await expect(
      forbidden.service.getDetails({ [VMID]: '100' }),
    ).rejects.toMatchObject({
      name: 'NotAllowedError',
      message: expect.stringContaining('"Homelab"'),
    });

    const unreachable = new ProxmoxDetailsService({
      connections: DefaultProxmoxConnectionsService.create(
        resolveProxmoxConnections({
          config: mockServices.rootConfig({ data: { connections: [HOMELAB] } }),
          pluginId: 'proxmox',
        }),
      ),
      logger: mockServices.logger.mock(),
      createClient: options =>
        ProxmoxClient.create({
          ...options,
          fetchApi: async () => {
            throw new Error('connect ECONNREFUSED');
          },
        }),
    });
    await expect(unreachable.getDetails({ [VMID]: '100' })).rejects.toThrow(
      /"Homelab".*could not be reached/,
    );
  });

  it('reads a group of guests named by id, tag or pool, with its totals', async () => {
    const { details, requests } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: shopProxmox() },
    });

    const byId = await details.getDetails({
      [VMID]: '102, 101, 999',
      [NODE]: 'pve1',
    });
    expect(byId).toEqual({
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      webUrl: 'https://pve.example.com:8006',
      type: 'guests',
      selector: { vmids: [101, 102, 999] },
      guests: [
        expect.objectContaining({
          type: 'vm',
          vmid: 101,
          name: 'web-01',
          node: 'pve1',
          status: 'running',
          tags: ['shop', 'web'],
          pool: 'pool-prod',
          cpu: 0.5,
          cpus: 2,
          memory: { used: GIB, total: 2 * GIB },
        }),
        expect.objectContaining({ vmid: 102, node: 'pve2', status: 'stopped' }),
      ],
      runningCount: 1,
      // The stopped guest counts for what it may use, not for what is used.
      cpu: 0.5,
      cpus: 4,
      memory: { used: GIB, total: 4 * GIB },
      missing: [999],
    });
    // One request, whatever the size of the group, and nothing but reads.
    expect(requests()).toHaveLength(1);
    expect(requests()[0]).toMatchObject({
      method: 'GET',
      path: '/cluster/resources',
    });

    // Tags match in any case; the template and the untagged guest stay out.
    const byTag = await details.getDetails({ [TAG]: 'shop' });
    expect(byTag).toMatchObject({
      type: 'guests',
      selector: { tags: ['shop'] },
      runningCount: 2,
      cpu: 0.375,
      cpus: 6,
      memory: { used: 1.5 * GIB, total: 5 * GIB },
      disk: { used: 2 * GIB, total: 8 * GIB },
      missing: [],
    });
    expect(
      byTag.type === 'guests' && byTag.guests.map(guest => guest.vmid),
    ).toEqual([101, 102, 201]);

    const vmids = async (annotations: Record<string, string>) => {
      const group = await details.getDetails(annotations);
      return group.type === 'guests' && group.guests.map(guest => guest.vmid);
    };
    expect(await vmids({ [TAG]: 'web, db' })).toEqual([101, 102]);
    expect(await vmids({ [POOL]: 'pool-prod' })).toEqual([101, 102]);
    expect(await vmids({ [TAG]: 'shop', [POOL]: 'pool-dev' })).toEqual([201]);

    // Nothing matches: an empty group, not an error.
    expect(await details.getDetails({ [TAG]: 'nothing' })).toEqual({
      connectionTitle: 'Homelab',
      instance: 'pve.example.com:8006',
      webUrl: 'https://pve.example.com:8006',
      type: 'guests',
      selector: { tags: ['nothing'] },
      guests: [],
      runningCount: 0,
      missing: [],
    });
  });

  it('links to the console of what can be connected to, and of nothing else', async () => {
    const proxmox = fakeProxmox();
    const { service } = setup(proxmox);
    const consoleOf = async (annotations: Record<string, string>) => {
      const details = await service.getDetails(annotations);
      return 'consoleUrl' in details ? details.consoleUrl : undefined;
    };

    // A stopped container, a template and an offline node have no console.
    expect(await consoleOf({ [VMID]: '201' })).toBeUndefined();
    expect(await consoleOf({ [VMID]: '900' })).toBeUndefined();
    expect(await consoleOf({ [NODE]: 'pve2' })).toBeUndefined();
    expect(await consoleOf({ [INSTANCE]: 'Homelab' })).toBeUndefined();

    // A running container gets the terminal, on the node it is on right now.
    proxmox.on('GET', '/nodes/pve2/lxc/201/status/current', {
      data: { status: 'running', name: 'dns & co' },
    });
    expect(await consoleOf({ [VMID]: '201' })).toBe(
      'https://pve.example.com:8006/?console=lxc&xtermjs=1&vmid=201&vmname=dns+%26+co&node=pve2&resize=off&cmd=',
    );
    // A paused virtual machine cannot be talked to.
    proxmox.on('GET', '/nodes/pve1/qemu/100/status/current', {
      data: { status: 'paused' },
    });
    expect(await consoleOf({ [VMID]: '100' })).toBeUndefined();
  });
});
