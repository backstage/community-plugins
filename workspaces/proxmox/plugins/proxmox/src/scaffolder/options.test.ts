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

import { inventory } from '../__fixtures__/inventory';
import {
  isConnection,
  isValue,
  narrowingOf,
  optionsOf,
  sourceOf,
  valueOf,
} from './options';

const HOMELAB = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
};

describe('the options of the Proxmox pickers', () => {
  it('name a connection by title, host or URL, and read the list each kind needs', () => {
    expect(
      [
        undefined,
        ' ',
        'homelab',
        'PVE.example.com:8006',
        'https://pve.example.com:8006/',
        'Office',
        'pve.example.com',
        'https://pve.example.com',
      ].map(name => isConnection(name, HOMELAB)),
    ).toEqual([true, true, true, true, true, false, false, false]);

    expect(
      (
        [
          'connection',
          'node',
          'vm',
          'container',
          'template',
          'storage',
          'pool',
          'osTemplate',
        ] as const
      ).map(sourceOf),
    ).toEqual([
      'inventory',
      'inventory',
      'inventory',
      'inventory',
      'inventory',
      'inventory',
      'pools',
      'osTemplates',
    ]);
    // Nothing is offered before anything was read.
    expect(optionsOf('pool', {})).toEqual({ options: [], unavailable: [] });
  });

  it('offer what could be read, and name what could not', () => {
    const broken = {
      ...inventory,
      instances: inventory.instances.map(instance =>
        instance.connectionTitle === 'Office'
          ? { ...instance, error: { name: 'Error', message: 'no route' } }
          : instance,
      ),
      nodes: inventory.nodes.filter(node => node.connectionTitle !== 'Office'),
    };
    expect(optionsOf('node', { inventory: broken })).toEqual({
      options: [
        expect.objectContaining({ label: 'pve1', description: 'Homelab' }),
        expect.objectContaining({ label: 'pve2' }),
      ],
      unavailable: ['Office: no route'],
    });
    // Not when the template asks for another connection only.
    expect(
      optionsOf('node', { inventory: broken }, { connection: 'Homelab' })
        .unavailable,
    ).toEqual([]);
    // A connection that cannot be read is still one to choose.
    expect(
      optionsOf('connection', { inventory: broken }).options.map(option => [
        option.label,
        option.description,
      ]),
    ).toEqual([
      ['Homelab', 'pve.example.com:8006'],
      ['Office', 'office.example.com:8006 · could not be read'],
    ]);

    expect(
      optionsOf(
        'osTemplate',
        {
          osTemplates: {
            templates: [],
            unavailable: [
              {
                ...HOMELAB,
                storage: 'nas',
                error: { name: 'Error', message: 'storage is offline' },
              },
              {
                ...HOMELAB,
                storage: 'local',
                error: { name: 'Error', message: 'denied' },
              },
            ],
          },
        },
        { storage: 'nas' },
      ).unavailable,
    ).toEqual(['Homelab, storage nas: storage is offline']);

    // With one connection, an option does not repeat its name.
    const single = {
      ...inventory,
      instances: inventory.instances.slice(0, 1),
      nodes: inventory.nodes.filter(node => node.connectionTitle === 'Homelab'),
    };
    expect(
      optionsOf('node', { inventory: single }).options.map(
        option => option.description,
      ),
    ).toEqual([undefined, 'offline']);
  });

  it('turn a pick into the value of the field, and find it again', () => {
    const [db, web] = optionsOf('vm', { inventory }).options;
    expect(web.pick).toEqual({
      connection: 'Homelab',
      node: 'pve1',
      vmid: 100,
      name: 'web-01',
    });
    expect(valueOf('vm', 'number', web.pick)).toBe(100);
    expect(valueOf('vm', 'integer', web.pick)).toBe(100);
    expect(valueOf('vm', 'string', web.pick)).toBe('100');
    expect(valueOf('vm', 'object', web.pick)).toEqual(web.pick);
    expect(valueOf('node', 'string', web.pick)).toBe('pve1');
    expect(valueOf('connection', 'string', web.pick)).toBe('Homelab');
    expect(
      valueOf('osTemplate', 'string', { connection: 'Homelab', volid: 'l:x' }),
    ).toBe('l:x');
    expect(
      valueOf('pool', 'string', { connection: 'Homelab' }),
    ).toBeUndefined();

    expect(
      [100, '100', web.pick, { vmid: 100 }, 101, '', undefined, null].map(
        value => isValue('vm', value, web),
      ),
    ).toEqual([true, true, true, true, false, false, false, false]);
    // The same VMID elsewhere is another guest.
    expect(isValue('vm', { ...web.pick, connection: 'Office' }, web)).toBe(
      false,
    );
    expect(isValue('vm', { ...web.pick, node: 'pve2' }, web)).toBe(false);
    expect(isValue('vm', 101, db)).toBe(true);
  });

  it('take the narrowing from the template and from the fields it names', () => {
    expect(narrowingOf(undefined, undefined)).toEqual({});
    expect(
      optionsOf('template', { inventory }, { guestType: 'vm' }).options.map(
        option => option.label,
      ),
    ).toEqual(['debian-12 (900)']);
    expect(
      optionsOf('template', { inventory }, { guestType: 'container' }).options,
    ).toEqual([]);
    expect(
      narrowingOf(
        {
          connection: 'Homelab',
          connectionField: 'connection',
          nodeField: 'node',
          poolField: 'pool',
          storageField: 'storage',
          tags: ['dev'],
          content: ['rootdir'],
        },
        { connection: 'Office', node: 'pve1', pool: '', storage: null },
      ),
    ).toEqual({
      // What the template fixes wins over what a field holds.
      connection: 'Homelab',
      node: 'pve1',
      tags: ['dev'],
      content: ['rootdir'],
    });
    // A field with a whole address gives its part, and its connection.
    expect(
      narrowingOf(
        { nodeField: 'vm', poolField: 'team' },
        {
          vm: { connection: 'Homelab', node: 'pve2', vmid: 201 },
          team: { connection: 'Office', pool: 'finance' },
        },
      ),
    ).toEqual({ connection: 'Homelab', node: 'pve2', pool: 'finance' });
    expect(
      narrowingOf(
        { connectionField: 'connection', nodeField: 'vm' },
        { connection: 'Office', vm: { connection: 'Homelab', node: 'pve2' } },
      ),
    ).toEqual({ connection: 'Office', node: 'pve2' });
  });
});
