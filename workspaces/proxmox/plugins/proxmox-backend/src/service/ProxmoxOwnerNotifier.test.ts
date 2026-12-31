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
  createInventory,
  entity,
  HOMELAB,
  homelabProxmox,
  OFFICE,
  officeProxmox,
} from './__testUtils__/inventory';
import { ProxmoxOwnerNotifier } from './ProxmoxOwnerNotifier';

/** The time the test inventory makes its reports at. */
const NOW = Date.parse('2026-12-19T10:00:00Z') / 1000;
const HOMELAB_HOST = 'pve.example.com:8006';
const OFFICE_HOST = 'office.example.com:8006';

const owned = (
  kind: string,
  name: string,
  annotations: Record<string, string>,
  owner: string,
) => ({ ...entity(kind, name, annotations), spec: { owner } });

const ENTITIES = [
  owned(
    'Resource',
    'web-01',
    { 'proxmox.com/instance': HOMELAB_HOST, 'proxmox.com/vmid': '100' },
    'team-a',
  ),
  // A group of guests: web-01 carries the tag, so it has two owners.
  owned(
    'Component',
    'shop',
    { 'proxmox.com/instance': HOMELAB_HOST, 'proxmox.com/tag': 'prod' },
    'ops',
  ),
  owned(
    'Resource',
    'files',
    { 'proxmox.com/instance': OFFICE_HOST, 'proxmox.com/vmid': '100' },
    'team-a',
  ),
  // Nothing refers to the container "dns" (201) of the homelab.
];

/** Every node has one backup storage, with backups made that many days ago. */
function withBackups(
  proxmox: ReturnType<typeof homelabProxmox>,
  node: string,
  daysAgo: Record<number, number>,
) {
  return proxmox
    .on('GET', `/nodes/${node}/storage`, { data: [{ storage: 'local' }] })
    .on('GET', `/nodes/${node}/storage/local/content`, {
      data: Object.entries(daysAgo).map(([vmid, days]) => ({
        volid: `local:backup/${vmid}`,
        vmid: Number(vmid),
        ctime: NOW - days * 24 * 60 * 60,
      })),
    });
}

function setup(options?: {
  fallbackOwner?: string;
  send?: (notification: any) => Promise<void>;
  /** Days since the last backup, by guest id; none when left out. */
  homelab?: Record<number, number>;
  office?: Record<number, number>;
}) {
  const { inventory, reports, logger } = createInventory({
    connections: [HOMELAB, OFFICE],
    proxmox: {
      Homelab: withBackups(homelabProxmox(), 'pve1', options?.homelab ?? {}),
      Office: withBackups(officeProxmox(), 'office1', options?.office ?? {}),
    },
    entities: ENTITIES as any,
  });
  const send = jest.fn(options?.send ?? (async () => {}));
  const notifier = new ProxmoxOwnerNotifier({
    inventory,
    reports,
    notifications: { send },
    auth: mockServices.auth(),
    logger,
    fallbackOwner: options?.fallbackOwner,
  });
  const sent = () =>
    send.mock.calls.map(([notification]) => [
      notification.recipients.entityRef,
      notification.payload.title,
      notification.payload.description,
    ]);
  return { notifier, send, sent, logger };
}

describe('ProxmoxOwnerNotifier', () => {
  it('tells every owner which of their guests have no recent backup', async () => {
    const { notifier, send, sent } = setup();

    // Nobody owns the container "dns", and nobody is named to take those.
    expect(await notifier.notifyStaleBackups()).toEqual({
      notified: 2,
      failed: 0,
      unowned: 1,
    });
    expect(sent()).toEqual([
      [
        'group:default/ops',
        '1 Proxmox guest owned by group:ops has no recent backup',
        'web-01 (100 on Homelab). Without a recent backup a guest cannot be restored to how it was.',
      ],
      [
        'group:default/team-a',
        '2 Proxmox guests owned by group:team-a have no recent backup',
        'web-01 (100 on Homelab) and files (100 on Office). Without a recent backup a guest cannot be restored to how it was.',
      ],
    ]);
    expect(send.mock.calls[1][0]).toEqual({
      recipients: { type: 'entity', entityRef: 'group:default/team-a' },
      payload: {
        title: expect.any(String),
        description: expect.any(String),
        link: '/proxmox/guests?owner=mine',
        severity: 'high',
        topic: 'Proxmox backups',
        // The same every run, so that the notification is renewed.
        scope: 'proxmox:stale-backup:group:default/team-a',
      },
    });

    // With somebody to take what nobody owns.
    const platform = setup({ fallbackOwner: 'group:default/platform' });
    expect(await platform.notifier.notifyStaleBackups()).toEqual({
      notified: 3,
      failed: 0,
      unowned: 0,
    });
    expect(platform.send.mock.calls[2][0]).toMatchObject({
      recipients: { entityRef: 'group:default/platform' },
      payload: {
        title: '1 Proxmox guest that nobody owns has no recent backup',
        description: expect.stringContaining('dns (201 on Homelab)'),
        link: '/proxmox/reports',
      },
    });

    // A guest that was backed up yesterday is nobody's news; one whose
    // backup is two months old is.
    const some = setup({ homelab: { 100: 1, 201: 60 }, office: { 100: 1 } });
    expect(await some.notifier.notifyStaleBackups()).toEqual({
      notified: 0,
      failed: 0,
      unowned: 1,
    });
    expect(some.send).not.toHaveBeenCalled();
  });

  it('goes on when an owner cannot be told, and says so', async () => {
    const { notifier, sent, logger } = setup({
      send: async notification => {
        if (notification.recipients.entityRef === 'group:default/ops') {
          throw new Error('notifications are not installed');
        }
      },
    });

    expect(await notifier.notifyStaleBackups()).toEqual({
      notified: 1,
      failed: 1,
      unowned: 1,
    });
    expect(sent().map(([owner]) => owner)).toEqual([
      'group:default/ops',
      'group:default/team-a',
    ]);
    expect(logger.warn).toHaveBeenCalledWith(
      'Could not notify group:default/ops about 1 Proxmox guest: notifications are not installed',
    );
  });

  it('tells the owners of the guests of a node that these are about to move', async () => {
    const { notifier, send, sent } = setup({
      fallbackOwner: 'group:default/platform',
    });
    const drain = {
      instance: HOMELAB_HOST,
      connectionTitle: 'Homelab',
      node: 'pve1',
      guests: [
        { vmid: 100, name: 'web-01' },
        { vmid: 201, name: 'dns' },
        // Not in the inventory: nobody to tell.
        { vmid: 555 },
      ],
    };

    expect(await notifier.notifyDrain(drain)).toEqual({
      notified: 3,
      failed: 0,
      unowned: 1,
    });
    // The guest 100 of the office is another guest.
    expect(sent()).toEqual([
      [
        'group:default/ops',
        'Proxmox node pve1 of Homelab is being emptied',
        'web-01 (100 on Homelab) of group:ops is moved to another node. Virtual machines keep running; running containers are restarted.',
      ],
      [
        'group:default/team-a',
        'Proxmox node pve1 of Homelab is being emptied',
        'web-01 (100 on Homelab) of group:team-a is moved to another node. Virtual machines keep running; running containers are restarted.',
      ],
      [
        'group:default/platform',
        'Proxmox node pve1 of Homelab is being emptied',
        'dns (201 on Homelab), which nobody owns, is moved to another node. Virtual machines keep running; running containers are restarted.',
      ],
    ]);
    expect(send.mock.calls[0][0].payload).toMatchObject({
      link: '/proxmox/guests?owner=mine',
      severity: 'normal',
      topic: 'Proxmox maintenance',
      scope: `proxmox:drain:${HOMELAB_HOST}/pve1:group:default/ops`,
    });
    expect(send.mock.calls[2][0].payload.link).toBe(
      `/proxmox/instances/${encodeURIComponent(HOMELAB_HOST)}/nodes/pve1`,
    );

    // Nothing to move, nobody to tell, and Proxmox is not asked.
    const idle = setup();
    expect(await idle.notifier.notifyDrain({ ...drain, guests: [] })).toEqual({
      notified: 0,
      failed: 0,
      unowned: 0,
    });
    expect(idle.send).not.toHaveBeenCalled();
  });

  it('names five guests and counts the rest', async () => {
    const { inventory, reports, logger } = createInventory({
      connections: [HOMELAB],
      proxmox: { Homelab: homelabProxmox() },
    });
    jest.spyOn(inventory, 'getInventory').mockResolvedValue({
      instances: [],
      nodes: [],
      storages: [],
      guests: [1, 2, 3, 4, 5, 6, 7].map(n => ({
        instance: HOMELAB_HOST,
        connectionTitle: 'Homelab',
        vmid: 100 + n,
        name: `vm-${n}`,
        ownerRefs: ['group:default/team-a'],
      })) as any,
    });
    const send = jest.fn(async (_: any) => {});
    const notifier = new ProxmoxOwnerNotifier({
      inventory,
      reports,
      notifications: { send },
      auth: mockServices.auth(),
      logger,
    });

    await notifier.notifyDrain({
      instance: HOMELAB_HOST,
      connectionTitle: 'Homelab',
      node: 'pve1',
      guests: [1, 2, 3, 4, 5, 6, 7].map(n => ({ vmid: 100 + n })),
    });

    expect(send.mock.calls[0][0].payload.description).toMatch(
      /^vm-1 \(101 on Homelab\), .*vm-5 \(105 on Homelab\) and 2 more of group:team-a are moved/,
    );
  });
});
