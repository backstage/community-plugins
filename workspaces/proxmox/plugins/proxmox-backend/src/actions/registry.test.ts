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
import { PROXMOX_ACTION_NAMES } from './index';
import { setupActions } from '../__testUtils__/actionHarness';

describe('Proxmox action registration', () => {
  it('registers every action exactly once', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    expect(actions.map(action => action.name).sort()).toEqual(
      [...PROXMOX_ACTION_NAMES].sort(),
    );
  });

  it('registers twenty-five actions', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    expect(actions).toHaveLength(25);
  });

  it('declares attributes that match what each action does', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();
    const attributes = Object.fromEntries(
      actions.map(action => [action.name, action.attributes]),
    );

    const readOnly = { readOnly: true, idempotent: true, destructive: false };
    expect(attributes['list-nodes']).toEqual(readOnly);
    expect(attributes['get-vm']).toEqual(readOnly);
    expect(attributes['get-container']).toEqual(readOnly);
    expect(attributes['wait-for-tasks']).toEqual(readOnly);
    expect(attributes['wait-for-guest-addresses']).toEqual(readOnly);
    expect(attributes['list-guests']).toEqual(readOnly);
    expect(attributes['get-report']).toEqual(readOnly);
    expect(attributes['get-health']).toEqual(readOnly);
    expect(attributes['get-capacity']).toEqual(readOnly);
    expect(attributes['get-maintenance']).toEqual(readOnly);

    expect(attributes['set-vm-power-state'].destructive).toBe(true);
    expect(attributes['set-container-power-state'].destructive).toBe(true);
    expect(attributes['delete-vm'].destructive).toBe(true);
    expect(attributes['delete-container'].destructive).toBe(true);
    expect(attributes['delete-pool'].destructive).toBe(true);
    expect(attributes['migrate-vm'].destructive).toBe(true);
    expect(attributes['migrate-container'].destructive).toBe(true);
    expect(attributes['drain-node'].destructive).toBe(true);

    expect(attributes['update-vm-config'].idempotent).toBe(true);
    expect(attributes['update-container-config']).toEqual({
      readOnly: false,
      idempotent: true,
      destructive: false,
    });
    expect(attributes['update-pool'].idempotent).toBe(true);
  });

  it('gives every action inputs of its own, with no kind discriminator', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    for (const action of actions) {
      const properties = Object.keys(
        (action.schema.input as { properties?: object }).properties ?? {},
      );
      // Each action targets one kind of resource, so nothing selects between
      // a VM and a container at call time.
      expect([action.name, properties]).toEqual([
        action.name,
        expect.not.arrayContaining(['type', 'kind']),
      ]);
    }
  });

  it('marks only the read-only actions as dry-run safe', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    const dryRunnable = actions
      .filter(
        action =>
          action.attributes.readOnly === true &&
          action.attributes.destructive === false,
      )
      .map(action => action.name)
      .sort();

    expect(dryRunnable).toEqual([
      'get-capacity',
      'get-container',
      'get-health',
      'get-maintenance',
      'get-report',
      'get-vm',
      'list-guests',
      'list-nodes',
      'wait-for-guest-addresses',
      'wait-for-tasks',
    ]);
  });

  it('says when an action ended, whether it worked or not', async () => {
    const afterAction = jest.fn();
    const proxmox = FakeProxmox.create()
      .on('GET', '/nodes', { data: [{ node: 'pve', status: 'online' }] })
      .on('GET', '/nodes/pve/lxc/201/status/current', {
        data: { status: 'running' },
      });
    const { invoke } = setupActions({ proxmox, afterAction });

    await invoke('list-nodes', {});
    expect(afterAction).toHaveBeenCalledTimes(1);

    // A running container is not deleted; the action ended all the same.
    await expect(
      invoke('delete-container', { node: 'pve', vmid: 201 }),
    ).rejects.toThrow(/is running/);
    expect(afterAction).toHaveBeenCalledTimes(2);

    // The actions that read the inventory are not what changes it.
    await invoke('get-health', {}).catch(() => {});
    expect(afterAction).toHaveBeenCalledTimes(2);
  });

  it('declares no secrets schema, which templates cannot supply', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    for (const action of actions) {
      expect(action.schema.secrets).toBeUndefined();
    }
  });

  it('lets every action name the connection to act on', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    for (const action of actions) {
      const input = action.schema.input as {
        properties?: Record<string, unknown>;
        required?: string[];
      };
      expect(input.properties).toHaveProperty('connection');
      expect(input.required ?? []).not.toContain('connection');
    }
  });

  it('reports the connection it acted on', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    for (const action of actions) {
      const output = action.schema.output as {
        properties?: Record<string, unknown>;
      };
      expect(output.properties).toHaveProperty('connectionTitle');
    }
  });

  it('fails with a clear message when no connection is configured', async () => {
    const { invoke } = setupActions({ connections: [] });

    await expect(invoke('list-nodes')).rejects.toThrow(
      /No Proxmox connection is configured/,
    );
  });

  it('acts on the connection the input names', async () => {
    const { invoke, proxmox } = setupActions({
      connections: [
        {
          type: 'proxmox',
          title: 'One',
          baseUrl: 'https://one.example.com:8006',
          auth: [
            { method: 'token', tokenId: 'root@pam!t', secret: 'secret-one' },
          ],
        },
        {
          type: 'proxmox',
          title: 'Two',
          baseUrl: 'https://two.example.com:8006',
          auth: [
            { method: 'token', tokenId: 'root@pam!t', secret: 'secret-two' },
          ],
        },
      ],
    });
    proxmox.on('GET', '/nodes', { data: [{ node: 'pve', status: 'online' }] });

    const result = await invoke('list-nodes', { connection: 'Two' });

    expect(result.output).toMatchObject({ connectionTitle: 'Two' });
  });

  it('refuses to guess when several connections are configured', async () => {
    const { invoke } = setupActions({
      connections: [
        {
          type: 'proxmox',
          title: 'One',
          baseUrl: 'https://one.example.com:8006',
          auth: [
            { method: 'token', tokenId: 'root@pam!t', secret: 'secret-one' },
          ],
        },
        {
          type: 'proxmox',
          title: 'Two',
          baseUrl: 'https://two.example.com:8006',
          auth: [
            { method: 'token', tokenId: 'root@pam!t', secret: 'secret-two' },
          ],
        },
      ],
    });

    await expect(invoke('list-nodes')).rejects.toThrow(/"One", "Two"/);
  });

  it('rejects input that does not match the schema before calling Proxmox', async () => {
    const { invoke, proxmox } = setupActions();

    await expect(invoke('get-vm', { node: 'pve' })).rejects.toThrow(
      /Invalid input/,
    );
    expect(proxmox.requests).toHaveLength(0);
  });
});
