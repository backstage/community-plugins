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
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { FakeProxmox } from '@backstage-community/plugin-proxmox-node/testUtils';
import { completedTask, setupActions } from '../__testUtils__/actionHarness';
import { PROXMOX_ACTION_AUDITS } from './audits';

const DENY = { result: AuthorizeResult.DENY } as const;
const DELETE_TASK = 'UPID:pve:0005:qmdestroy:101:root@pam:';
const CONFIG_TASK = 'UPID:pve:0002:qmconfig:101:root@pam:';

/** A stopped VM 101 that can be read, changed and deleted. */
function fake() {
  const proxmox = FakeProxmox.create()
    .on('GET', '/nodes/pve/qemu/101/status/current', {
      data: { status: 'stopped', uptime: 0 },
    })
    .on('GET', '/nodes/pve/qemu/101/config', {
      data: { name: 'web-01', cores: 2, memory: 2048 },
    })
    .on('POST', '/nodes/pve/qemu/101/config', { data: CONFIG_TASK })
    .on('DELETE', '/nodes/pve/qemu/101', { data: DELETE_TASK })
    .on('DELETE', '/nodes/pve/qemu/102', {
      status: 500,
      errors: { detail: 'VM is locked (backup)' },
    })
    .on('GET', '/nodes/pve/qemu/102/status/current', {
      data: { status: 'stopped' },
    })
    .on('GET', '/nodes', { data: [] });
  completedTask(proxmox, 'pve', CONFIG_TASK);
  return completedTask(proxmox, 'pve', DELETE_TASK);
}

describe('the audit events of the Proxmox actions', () => {
  it('give every action that changes Proxmox an event, with a severity for what can be lost', async () => {
    const { registry } = setupActions();
    const { actions } = await registry.list();

    const writing = actions
      .filter(action => !action.attributes.readOnly)
      .map(action => action.name)
      .sort();
    expect(writing.length).toBeGreaterThan(0);
    expect(Object.keys(PROXMOX_ACTION_AUDITS).sort()).toEqual(writing);

    const bySeverity = (severity: string) =>
      Object.entries(PROXMOX_ACTION_AUDITS)
        .filter(([, audit]) => audit.severityLevel === severity)
        .map(([name, audit]) => `${name}: ${audit.eventId}`)
        .sort();
    expect(bySeverity('high')).toEqual([
      'delete-container: guest-delete',
      'delete-pool: pool-delete',
      'delete-vm: guest-delete',
      'drain-node: node-drain',
    ]);
    expect(bySeverity('medium')).toEqual([
      'clone-vm: guest-create',
      'create-container: guest-create',
      'create-pool: pool-create',
      'create-vm: guest-create',
      'migrate-container: guest-migrate',
      'migrate-vm: guest-migrate',
      'set-container-power-state: guest-power',
      'set-vm-power-state: guest-power',
      'update-container-config: guest-update',
      'update-pool: pool-update',
      'update-vm-config: guest-update',
    ]);
    expect(bySeverity('low')).toEqual([]);
  });

  it('record a change with who ran what on what, and how it ended', async () => {
    const proxmox = fake();
    const { invoke, events, auditor } = setupActions({ proxmox });

    await invoke(
      'delete-vm',
      { node: 'pve', vmid: 101 },
      mockCredentials.user(),
    );
    expect(events).toEqual([
      {
        eventId: 'guest-delete',
        severityLevel: 'high',
        meta: {
          actionId: 'proxmox:delete-vm',
          actor: 'user:default/mock',
          node: 'pve',
          vmid: 101,
        },
        outcome: 'success',
        result: { taskId: DELETE_TASK },
      },
    ]);

    // What Proxmox refuses is a failed event with what it said. A service
    // that calls is named as one.
    await expect(
      invoke(
        'delete-vm',
        { node: 'pve', vmid: 102 },
        mockCredentials.service(),
      ),
    ).rejects.toThrow('VM is locked');
    expect(events[1]).toMatchObject({
      eventId: 'guest-delete',
      meta: { vmid: 102, actor: 'service:external:test-service' },
      outcome: 'fail',
      error: expect.objectContaining({
        message: expect.stringContaining('VM is locked'),
      }),
    });

    // Only what identifies the guest is recorded, never what it is given.
    const secret = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIGtest jane@laptop';
    await invoke('update-vm-config', {
      node: 'pve',
      vmid: 101,
      ciuser: 'deploy',
      sshKeys: secret,
      nameserver: '10.0.0.1',
    });
    expect(events[2]).toEqual({
      eventId: 'guest-update',
      severityLevel: 'medium',
      meta: {
        actionId: 'proxmox:update-vm-config',
        actor: expect.any(String),
        node: 'pve',
        vmid: 101,
      },
      outcome: 'success',
      result: { taskId: CONFIG_TASK },
    });
    expect(JSON.stringify(events)).not.toMatch(
      /ssh-ed25519|deploy|10\.0\.0\.1/,
    );
    expect(events).toHaveLength(3);

    // A change that cannot be recorded is not made.
    auditor.createEvent.mockRejectedValueOnce(new Error('audit log is down'));
    const before = proxmox.requests.length;
    await expect(
      invoke('delete-vm', { node: 'pve', vmid: 101 }),
    ).rejects.toThrow('audit log is down');
    expect(proxmox.requests).toHaveLength(before);
  });

  it('record a refusal, of a change with its own event and of a read as a denied access', async () => {
    const proxmox = fake();
    const { invoke, events } = setupActions({ proxmox, decide: () => DENY });

    await expect(
      invoke('delete-vm', { node: 'pve', vmid: 101 }),
    ).rejects.toThrow('requires the "proxmox.guest.delete" permission');
    await expect(invoke('get-vm', { node: 'pve', vmid: 101 })).rejects.toThrow(
      'requires the "proxmox.inventory.read" permission',
    );
    await expect(invoke('list-guests')).rejects.toThrow(
      'requires the "proxmox.inventory.read" permission',
    );

    expect(events).toMatchObject([
      {
        eventId: 'guest-delete',
        severityLevel: 'high',
        meta: { actionId: 'proxmox:delete-vm', vmid: 101 },
        outcome: 'fail',
        error: { name: 'NotAllowedError' },
      },
      {
        eventId: 'access-denied',
        severityLevel: 'low',
        meta: {
          actionId: 'proxmox:get-vm',
          permission: 'proxmox.inventory.read',
          actor: expect.any(String),
          vmid: 101,
        },
        outcome: 'fail',
      },
      {
        eventId: 'access-denied',
        meta: {
          actionId: 'proxmox:list-guests',
          permission: 'proxmox.inventory.read',
        },
        outcome: 'fail',
      },
    ]);
    expect(events).toHaveLength(3);
    expect(proxmox.requests).toEqual([]);
  });

  it('record reads only when asked to, and the same read once per interval', async () => {
    const read = { node: 'pve', vmid: 101 };

    // Not by default.
    const quiet = setupActions({ proxmox: fake() });
    await quiet.invoke('get-vm', read);
    await quiet.invoke('list-guests');
    expect(quiet.events).toEqual([]);

    let now = 1_000_000;
    const { invoke, events } = setupActions({
      proxmox: fake(),
      audit: { reads: true, readsRepeatMs: 300_000, now: () => now },
    });
    for (let i = 0; i < 12; i++) {
      await invoke('get-vm', read);
      now += 5_000;
    }
    expect(events).toEqual([
      {
        eventId: 'guest-fetch',
        severityLevel: 'low',
        meta: {
          actionId: 'proxmox:get-vm',
          actor: expect.any(String),
          node: 'pve',
          vmid: 101,
        },
        outcome: 'success',
        result: undefined,
      },
    ]);

    // Again once the interval has passed, and for something else at once.
    now += 300_000;
    await invoke('get-vm', read);
    await invoke('list-guests');
    await invoke('list-guests');
    // Not every read is one to record.
    await invoke('list-nodes');
    expect(events.map(event => event.eventId)).toEqual([
      'guest-fetch',
      'guest-fetch',
      'inventory-fetch',
    ]);

    // With no interval, every read is recorded.
    const every = setupActions({
      proxmox: fake(),
      audit: { reads: true, readsRepeatMs: 0 },
    });
    await every.invoke('get-vm', read);
    await every.invoke('get-vm', read);
    expect(every.events.map(event => event.eventId)).toEqual([
      'guest-fetch',
      'guest-fetch',
    ]);
  });
});
