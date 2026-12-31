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
  AuthorizeResult,
  PermissionCondition,
  PermissionCriteria,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import { JsonObject, JsonValue } from '@backstage/types';
import { proxmoxConditions } from '@backstage-community/plugin-proxmox-node';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { completedTask, setupActions } from '../__testUtils__/actionHarness';
import { PROXMOX_ACTION_GUARDS } from './guards';

const DENY: PolicyDecision = { result: AuthorizeResult.DENY };
const only = (
  conditions: PermissionCriteria<PermissionCondition>,
): PolicyDecision => ({
  result: AuthorizeResult.CONDITIONAL,
  pluginId: 'proxmox',
  resourceType: 'proxmox-resource',
  conditions,
});

/** The least an action accepts, made from what its schema requires. */
function leastInput(schema: {
  properties?: Record<
    string,
    { type?: string; enum?: unknown[]; minimum?: number }
  >;
  required?: string[];
}): JsonObject {
  return Object.fromEntries(
    (schema.required ?? []).map((name): [string, JsonValue] => {
      const property = schema.properties?.[name] ?? {};
      if (property.enum) {
        return [name, property.enum[0] as JsonValue];
      }
      if (property.type === 'number' || property.type === 'integer') {
        return [name, Math.max(property.minimum ?? 0, 100)];
      }
      if (property.type === 'boolean') {
        return [name, true];
      }
      return [name, property.type === 'array' ? [] : 'pve'];
    }),
  );
}

const changes = (proxmox: FakeProxmox) =>
  proxmox.requests.filter(request => request.method !== 'GET');

describe('the permissions of the Proxmox actions', () => {
  it('guard every action, each with the permission for what it does', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    // The actions that read the whole inventory ask for their permissions
    // themselves, to answer about what those cover.
    const OF_THE_INVENTORY = [
      'list-guests',
      'get-report',
      'get-health',
      'get-capacity',
      'get-maintenance',
    ];
    expect(actions.map(action => action.name).sort()).toEqual(
      [...Object.keys(PROXMOX_ACTION_GUARDS), ...OF_THE_INVENTORY].sort(),
    );
    // What only reads asks for a permission to read, and nothing else does.
    for (const action of actions) {
      const guarded = PROXMOX_ACTION_GUARDS[action.name];
      expect([
        action.name,
        guarded ? guarded.permission.attributes.action === 'read' : true,
      ]).toEqual([action.name, action.attributes.readOnly]);
    }

    const by = (permission: string) =>
      Object.entries(PROXMOX_ACTION_GUARDS)
        .filter(([, guarded]) => guarded.permission.name === permission)
        .map(([name, guarded]) => `${name}: ${guarded.about}`);
    expect({
      inventory: by('proxmox.inventory.read'),
      tasks: by('proxmox.task.read'),
      guestInfo: by('proxmox.guest.info.read'),
      create: by('proxmox.guest.create'),
      update: by('proxmox.guest.update'),
      power: by('proxmox.guest.power'),
      delete: by('proxmox.guest.delete'),
      migrate: by('proxmox.guest.migrate'),
      pools: by('proxmox.pool.manage'),
    }).toEqual({
      inventory: [
        'list-nodes: instance',
        'get-vm: guest',
        'get-container: guest',
      ],
      tasks: ['wait-for-tasks: instance'],
      guestInfo: ['wait-for-guest-addresses: guest'],
      create: ['create-vm: node', 'clone-vm: node', 'create-container: node'],
      update: ['update-vm-config: guest', 'update-container-config: guest'],
      power: ['set-vm-power-state: guest', 'set-container-power-state: guest'],
      delete: ['delete-vm: guest', 'delete-container: guest'],
      migrate: [
        'migrate-vm: guest',
        'migrate-container: guest',
        'drain-node: node',
      ],
      pools: [
        'create-pool: instance',
        'update-pool: instance',
        'delete-pool: instance',
      ],
    });
  });

  it('refuse a caller without the permission before Proxmox is asked anything', async () => {
    const proxmox = FakeProxmox.create();
    const { registry, invoke, permissions } = setupActions({
      proxmox,
      decide: () => DENY,
    });
    const { actions } = await registry.list();

    for (const action of actions) {
      const guarded = PROXMOX_ACTION_GUARDS[action.name];
      if (!guarded) {
        continue;
      }
      await expect(
        invoke(action.name, leastInput(action.schema.input as object)),
      ).rejects.toThrow(
        `You are not allowed to run proxmox:${action.name}; it requires the "${guarded.permission.name}" permission`,
      );
      expect(permissions.authorizeConditional).toHaveBeenLastCalledWith(
        [{ permission: guarded.permission }],
        { credentials: expect.anything() },
      );
    }
    expect(proxmox.requests).toEqual([]);
    expect(permissions.authorizeConditional).toHaveBeenCalledTimes(
      Object.keys(PROXMOX_ACTION_GUARDS).length,
    );
  });

  it('take one permission for one thing: who may power need not be who may delete', async () => {
    const TASK = 'UPID:pve:0001:qmstart:101:root@pam:';
    const proxmox = completedTask(
      FakeProxmox.create()
        .on('GET', '/nodes/pve/qemu/101/status/current', {
          data: { status: 'stopped' },
        })
        .on('POST', '/nodes/pve/qemu/101/status/start', { data: TASK }),
      'pve',
      TASK,
    );
    const { invoke } = setupActions({
      proxmox,
      decide: permission =>
        permission === 'proxmox.guest.power' ? undefined : DENY,
    });

    await invoke('set-vm-power-state', {
      node: 'pve',
      vmid: 101,
      state: 'start',
    });
    expect(changes(proxmox).map(request => request.path)).toEqual([
      '/nodes/pve/qemu/101/status/start',
    ]);
    await expect(
      invoke('delete-vm', { node: 'pve', vmid: 101 }),
    ).rejects.toThrow('requires the "proxmox.guest.delete" permission');
    expect(changes(proxmox)).toHaveLength(1);
  });

  it('decide a permission with conditions for what the action is about', async () => {
    const DELETE = 'UPID:pve:0005:vzdestroy:201:root@pam:';
    const estate = () =>
      completedTask(
        FakeProxmox.create()
          .on('GET', '/cluster/resources', {
            data: [
              { type: 'node', node: 'pve', status: 'online' },
              {
                type: 'lxc',
                vmid: 201,
                node: 'pve',
                status: 'stopped',
                tags: 'dev',
              },
              {
                type: 'lxc',
                vmid: 202,
                node: 'pve',
                status: 'stopped',
                tags: 'prod',
              },
            ],
          })
          .on('GET', '/nodes/pve/lxc/201/status/current', {
            data: { status: 'stopped' },
          })
          .on('DELETE', '/nodes/pve/lxc/201', { data: DELETE })
          .on('POST', '/pools', { data: null })
          .on('GET', '/pools', { data: [] }),
        'pve',
        DELETE,
      );

    // The guest: who may delete what is tagged "dev".
    const tagged = estate();
    const dev = setupActions({
      proxmox: tagged,
      decide: () => only(proxmoxConditions.hasTag({ tags: ['dev'] })),
    });
    await dev.invoke('delete-container', { node: 'pve', vmid: 201 });
    expect(changes(tagged).map(request => request.path)).toEqual([
      '/nodes/pve/lxc/201',
    ]);
    await expect(
      dev.invoke('delete-container', {
        node: 'pve',
        vmid: 202,
        stopIfRunning: true,
      }),
    ).rejects.toThrow(
      'You are not allowed to run proxmox:delete-container for the guest 202; your "proxmox.guest.delete" permission does not cover it',
    );
    // What is not there is nobody's to delete.
    await expect(
      dev.invoke('delete-vm', { node: 'pve', vmid: 999 }),
    ).rejects.toThrow('for the guest 999');
    // A node and an instance carry no tag.
    await expect(dev.invoke('drain-node', { node: 'pve' })).rejects.toThrow(
      'for the node "pve"; your "proxmox.guest.migrate" permission does not cover it',
    );
    await expect(dev.invoke('create-pool', { poolid: 'x' })).rejects.toThrow(
      'for this Proxmox instance; your "proxmox.pool.manage" permission does not cover it',
    );
    expect(changes(tagged)).toHaveLength(1);

    // The instance: who may act on this instance, and on another only.
    const here = estate();
    const local = setupActions({
      proxmox: here,
      decide: () =>
        only(proxmoxConditions.isInstance({ instances: ['localhost:8006'] })),
    });
    await local.invoke('create-pool', { poolid: 'team-a' });
    expect(changes(here).map(request => request.path)).toEqual(['/pools']);

    const elsewhere = estate();
    const lab = setupActions({
      proxmox: elsewhere,
      decide: () =>
        only(
          proxmoxConditions.isInstance({ instances: ['lab.example.com:8006'] }),
        ),
    });
    await expect(
      lab.invoke('create-vm', { node: 'pve', name: 'web-02' }),
    ).rejects.toThrow(
      'You are not allowed to run proxmox:create-vm for the node "pve"; your "proxmox.guest.create" permission does not cover it',
    );
    await expect(
      lab.invoke('create-pool', { poolid: 'team-a' }),
    ).rejects.toThrow('does not cover it');
    expect(changes(elsewhere)).toEqual([]);
  });
});
