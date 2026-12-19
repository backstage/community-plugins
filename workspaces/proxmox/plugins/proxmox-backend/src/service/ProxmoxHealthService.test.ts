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

import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { createInventory, HOMELAB, SECRET } from './__testUtils__/inventory';
import { healthLevel, toCephHealth } from './ProxmoxHealthService';

const NO_CEPH = { status: 500, raw: 'binary not installed: /usr/bin/ceph-mon' };

/** A cluster of three nodes, as far as nothing else is said. */
function cluster(parts?: {
  offline?: string[];
  quorate?: number;
  ha?: object[];
  ceph?: object;
  updates?: Record<string, object>;
}) {
  const proxmox = FakeProxmox.create()
    .on('GET', '/cluster/resources', {
      data: ['pve3', 'pve1', 'pve2'].map(node => ({
        type: 'node',
        node,
        status: parts?.offline?.includes(node) ? 'offline' : 'online',
      })),
    })
    .on('GET', '/cluster/status', {
      data: [
        {
          type: 'cluster',
          name: 'lab',
          nodes: 3,
          quorate: parts?.quorate ?? 1,
        },
        { type: 'node', name: 'pve1', online: 1 },
      ],
    })
    .on('GET', '/cluster/ha/status/current', {
      data: parts?.ha ?? [
        {
          id: 'quorum',
          type: 'quorum',
          status: 'OK',
          quorate: 1,
          node: 'pve1',
        },
      ],
    })
    .on('GET', '/cluster/ceph/status', parts?.ceph ?? NO_CEPH);
  for (const node of ['pve1', 'pve2', 'pve3']) {
    proxmox.on(
      'GET',
      `/nodes/${node}/apt/update`,
      parts?.updates?.[node] ?? { data: [] },
    );
  }
  return proxmox;
}

function setup(proxmox: FakeProxmox) {
  const { health } = createInventory({
    connections: [HOMELAB],
    proxmox: { Homelab: proxmox },
  });
  return { health, proxmox };
}

describe('ProxmoxHealthService', () => {
  it('reports a healthy cluster with its pending updates, reading only', async () => {
    const { health, proxmox } = setup(
      cluster({
        updates: {
          pve1: {
            data: Array.from({ length: 12 }, (_, n) => ({ Package: `p${n}` })),
          },
        },
      }),
    );

    await expect(health.getHealth('pve.example.com:8006')).resolves.toEqual({
      // Updates are worth knowing, and nothing to worry about.
      level: 'ok',
      cluster: { name: 'lab', quorate: true },
      nodes: [
        { node: 'pve1', status: 'online', pendingUpdates: 12 },
        { node: 'pve2', status: 'online', pendingUpdates: 0 },
        { node: 'pve3', status: 'online', pendingUpdates: 0 },
      ],
      // Readable, and not used.
      ha: { services: [] },
      warnings: [],
    });
    expect(proxmox.requests.every(r => r.method === 'GET')).toBe(true);
    expect(proxmox.requests.map(r => r.path).sort()).toEqual([
      '/cluster/ceph/status',
      '/cluster/ha/status/current',
      '/cluster/resources',
      '/cluster/status',
      '/nodes/pve1/apt/update',
      '/nodes/pve2/apt/update',
      '/nodes/pve3/apt/update',
    ]);
  });

  it('says what is wrong: a node down, services in trouble, Ceph unwell', async () => {
    const down = setup(cluster({ offline: ['pve2'] }));
    const nodeDown = await down.health.getHealth(undefined);
    expect(nodeDown.level).toBe('warning');
    expect(nodeDown.cluster).toEqual({ name: 'lab', quorate: true });
    expect(nodeDown.nodes).toEqual([
      { node: 'pve1', status: 'online', pendingUpdates: 0 },
      // Not asked for its updates, and not blamed for it.
      { node: 'pve2', status: 'offline' },
      { node: 'pve3', status: 'online', pendingUpdates: 0 },
    ]);
    expect(nodeDown.warnings).toEqual([]);
    expect(down.proxmox.requestsFor('GET', '/nodes/pve2/apt/update')).toEqual(
      [],
    );

    const troubled = await setup(
      cluster({
        ha: [
          { id: 'quorum', type: 'quorum', quorate: 1 },
          {
            id: 'master',
            type: 'master',
            node: 'pve1',
            status: 'pve1 (active)',
          },
          { id: 'lrm:pve1', type: 'lrm', node: 'pve1' },
          {
            id: 'service:vm:101',
            type: 'service',
            sid: 'vm:101',
            state: 'started',
            node: 'pve1',
          },
          {
            id: 'service:vm:100',
            type: 'service',
            sid: 'vm:100',
            state: 'error',
            node: 'pve2',
          },
          // Older versions name the service only in the id.
          { id: 'service:ct:201', type: 'service', state: 'recovery' },
        ],
        ceph: {
          data: {
            health: {
              status: 'HEALTH_WARN',
              checks: {
                POOL_NEARFULL: {
                  severity: 'HEALTH_WARN',
                  summary: { message: '1 pool(s) nearfull' },
                },
                OSD_DOWN: {
                  severity: 'HEALTH_WARN',
                  summary: { message: '1 osds down' },
                },
              },
            },
          },
        },
      }),
    ).health.getHealth(undefined);
    expect(troubled).toMatchObject({
      level: 'critical',
      ha: {
        manager: 'pve1',
        services: [
          { id: 'ct:201', state: 'recovery' },
          { id: 'vm:100', state: 'error', node: 'pve2' },
          { id: 'vm:101', state: 'started', node: 'pve1' },
        ],
      },
      ceph: {
        status: 'HEALTH_WARN',
        checks: [
          { name: 'OSD_DOWN', severity: 'HEALTH_WARN', summary: '1 osds down' },
          {
            name: 'POOL_NEARFULL',
            severity: 'HEALTH_WARN',
            summary: '1 pool(s) nearfull',
          },
        ],
      },
      warnings: [],
    });

    const lost = await setup(cluster({ quorate: 0 })).health.getHealth(
      undefined,
    );
    expect(lost).toMatchObject({
      level: 'critical',
      cluster: { name: 'lab', quorate: false },
    });
  });

  it('adds the parts up to a level', () => {
    const fine = {
      cluster: { quorate: true },
      nodes: [{ node: 'pve1', status: 'online', pendingUpdates: 40 }],
      ha: { services: [{ id: 'vm:100', state: 'started' }] },
    };
    const service = (state: string) => ({
      ...fine,
      ha: { services: [{ id: 'vm:100', state }] },
    });
    const ceph = (status: string) => ({
      ...fine,
      ceph: { status, checks: [] },
    });

    expect(healthLevel(fine)).toBe('ok');
    expect(healthLevel({ nodes: [] })).toBe('ok');
    expect(healthLevel(ceph('HEALTH_OK'))).toBe('ok');
    // On their way somewhere, or switched off on purpose.
    for (const state of ['stopped', 'disabled', 'migrate', 'freeze', 'new']) {
      expect([state, healthLevel(service(state))]).toEqual([state, 'ok']);
    }
    // A node Proxmox knows nothing about is not passed off as online.
    expect(
      healthLevel({ ...fine, nodes: [{ node: 'pve1', status: 'unknown' }] }),
    ).toBe('warning');
    expect(healthLevel(service('recovery'))).toBe('warning');
    expect(healthLevel(ceph('HEALTH_WARN'))).toBe('warning');
    // A status this plugin does not know is not passed off as fine.
    expect(healthLevel(ceph('HEALTH_UNKNOWN'))).toBe('warning');
    expect(healthLevel(service('error'))).toBe('critical');
    expect(healthLevel(service('fence'))).toBe('critical');
    expect(healthLevel(ceph('HEALTH_ERR'))).toBe('critical');
    expect(
      healthLevel({ ...ceph('HEALTH_WARN'), cluster: { quorate: false } }),
    ).toBe('critical');

    expect(toCephHealth({ health: { status: 'HEALTH_OK' } })).toEqual({
      status: 'HEALTH_OK',
      checks: [],
    });
    // Errors first; a check that says nothing more is still listed.
    expect(
      toCephHealth({
        health: {
          status: 'HEALTH_ERR',
          checks: {
            A_WARN: { severity: 'HEALTH_WARN' },
            Z_ERR: { severity: 'HEALTH_ERR', summary: { message: 'full' } },
          },
        },
      }),
    ).toEqual({
      status: 'HEALTH_ERR',
      checks: [
        { name: 'Z_ERR', severity: 'HEALTH_ERR', summary: 'full' },
        { name: 'A_WARN', severity: 'HEALTH_WARN' },
      ],
    });
    expect(toCephHealth(null)).toEqual({ status: 'unknown', checks: [] });
  });

  it('tells a standalone node from a cluster', async () => {
    const standalone = () =>
      FakeProxmox.create()
        .on('GET', '/cluster/resources', {
          data: [{ type: 'node', node: 'pve', status: 'online' }],
        })
        .on('GET', '/cluster/status', {
          data: [{ type: 'node', name: 'pve', online: 1 }],
        })
        .on('GET', '/cluster/ha/status/current', {
          data: [{ id: 'quorum', type: 'quorum', quorate: '1' }],
        })
        .on('GET', '/cluster/ceph/status', NO_CEPH)
        .on('GET', '/nodes/pve/apt/update', {
          data: [{ Package: 'pve-manager' }],
        });

    await expect(
      setup(standalone()).health.getHealth(undefined),
    ).resolves.toEqual({
      level: 'ok',
      nodes: [{ node: 'pve', status: 'online', pendingUpdates: 1 }],
      ha: { services: [] },
      warnings: [],
    });

    // A node whose status Proxmox does not know is still asked for its
    // updates, and reported as it is.
    await expect(
      setup(
        standalone().on('GET', '/cluster/resources', {
          data: [{ type: 'node', node: 'pve', status: 'unknown' }],
        }),
      ).health.getHealth(undefined),
    ).resolves.toMatchObject({
      level: 'warning',
      nodes: [{ node: 'pve', status: 'unknown', pendingUpdates: 1 }],
    });

    // The cluster status cannot be read: one node that has quorum is taken
    // to be on its own, and the reader is told what is missing.
    const unreadable = await setup(
      standalone().on('GET', '/cluster/status', {
        status: 500,
        raw: "can't open '/etc/ssh/ssh_host_rsa_key.pub' - No such file or directory",
      }),
    ).health.getHealth(undefined);
    expect(unreadable).toMatchObject({ level: 'ok', ha: { services: [] } });
    expect(unreadable).not.toHaveProperty('cluster');
    expect(unreadable.warnings).toEqual([
      {
        part: 'quorum',
        message:
          "The cluster status could not be read: can't open '/etc/ssh/ssh_host_rsa_key.pub' - No such file or directory",
      },
    ]);
  });

  it('takes a node the cluster knows nothing about as online when it answers', async () => {
    const silent = (answer: object) =>
      FakeProxmox.create()
        .on('GET', '/cluster/resources', {
          data: [{ type: 'node', node: 'pve', status: 'unknown' }],
        })
        .on('GET', '/cluster/status', {
          data: [{ type: 'node', name: 'pve', online: 1 }],
        })
        .on('GET', '/cluster/ha/status/current', {
          data: [{ id: 'quorum', type: 'quorum', quorate: '1' }],
        })
        .on('GET', '/cluster/ceph/status', NO_CEPH)
        .on('GET', '/nodes/pve/apt/update', { data: [] })
        .on('GET', '/nodes/pve/status', answer);

    await expect(
      setup(silent({ data: { uptime: 60 } })).health.getHealth(undefined),
    ).resolves.toMatchObject({
      level: 'ok',
      nodes: [{ node: 'pve', status: 'online', pendingUpdates: 0 }],
    });
    // No answer is no evidence: the node stays what the cluster said.
    await expect(
      setup(silent({ status: 595, raw: 'no route to host' })).health.getHealth(
        undefined,
      ),
    ).resolves.toMatchObject({
      level: 'warning',
      nodes: [{ node: 'pve', status: 'unknown' }],
    });
    // A node with a status is not asked.
    const { health, proxmox } = setup(cluster({ offline: ['pve2'] }));
    await health.getHealth(undefined);
    expect(
      proxmox.requests.filter(request =>
        /^\/nodes\/[^/]+\/status$/.test(request.path),
      ),
    ).toEqual([]);
  });

  it('keeps what it can read when parts fail', async () => {
    const denied = {
      status: 403,
      raw: 'Permission check failed (/, Sys.Audit)',
    };
    const { health } = setup(
      cluster({
        ha: [{ id: 'quorum', type: 'quorum', quorate: 0 }],
        ceph: {
          status: 500,
          raw: 'rados_connect failed - Operation not supported',
        },
        updates: {
          pve1: {
            status: 403,
            raw: 'Permission check failed (/nodes/pve1, Sys.Modify)',
          },
          pve2: {
            status: 403,
            raw: 'Permission check failed (/nodes/pve2, Sys.Modify)',
          },
          pve3: { status: 500, raw: 'apt is busy' },
        },
      }).on('GET', '/cluster/status', denied),
    );

    const result = await health.getHealth(undefined);
    expect(result).toEqual({
      // The HA status still knows that the quorum is lost.
      level: 'critical',
      cluster: { quorate: false },
      nodes: [
        { node: 'pve1', status: 'online' },
        { node: 'pve2', status: 'online' },
        { node: 'pve3', status: 'online' },
      ],
      ha: { services: [] },
      warnings: [
        {
          part: 'quorum',
          message:
            'The cluster status could not be read: Permission check failed (/, Sys.Audit)',
        },
        {
          part: 'ceph',
          message:
            'The health of Ceph could not be read: rados_connect failed - Operation not supported',
        },
        // One note for all nodes that refuse, and one for the node that failed.
        {
          part: 'updates',
          message:
            'The pending updates are not known: Proxmox lists them only to a connection with the privilege Sys.Modify on the nodes',
        },
        {
          part: 'updates',
          message:
            'The pending updates of the node pve3 could not be read: apt is busy',
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain(SECRET);

    // Nothing but the nodes: quorum unknown, HA unknown, and still an answer.
    const bare = await setup(
      cluster()
        .on('GET', '/cluster/status', denied)
        .on('GET', '/cluster/ha/status/current', denied)
        .on('GET', '/cluster/ceph/status', denied),
    ).health.getHealth(undefined);
    expect(bare.level).toBe('ok');
    expect(bare.cluster).toEqual({});
    expect(bare).not.toHaveProperty('ha');
    expect(bare).not.toHaveProperty('ceph');
    expect(bare.warnings.map(warning => warning.part)).toEqual([
      'quorum',
      'ha',
      'ceph',
    ]);

    // Without the nodes there is nothing to say.
    await expect(
      setup(cluster().on('GET', '/cluster/resources', denied)).health.getHealth(
        undefined,
      ),
    ).rejects.toMatchObject({ name: 'NotAllowedError' });
  });
});
