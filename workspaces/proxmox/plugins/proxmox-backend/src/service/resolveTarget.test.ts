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

import { isGroupMember, resolveProxmoxTarget } from './resolveTarget';

const INSTANCE = 'proxmox.com/instance';
const NODE = 'proxmox.com/node';
const VMID = 'proxmox.com/vmid';
const TAG = 'proxmox.com/tag';
const POOL = 'proxmox.com/pool';

describe('resolveProxmoxTarget', () => {
  it.each([
    [
      'a guest, ignoring its node annotation',
      { [INSTANCE]: 'pve.example.com:8006', [NODE]: 'pve1', [VMID]: '100' },
      { instance: 'pve.example.com:8006', kind: 'guest', vmid: 100 },
    ],
    [
      'a guest without an instance',
      { [VMID]: ' 101 ' },
      { kind: 'guest', vmid: 101 },
    ],
    [
      'a single id in a list as one guest, also next to selectors',
      { [VMID]: '101, 101,', [TAG]: 'shop', [POOL]: 'pool-prod' },
      { kind: 'guest', vmid: 101 },
    ],
    [
      'several ids as a group, sorted and without repetitions',
      { [INSTANCE]: 'Homelab', [VMID]: '201, 101,102 ,101', [NODE]: 'pve1' },
      { instance: 'Homelab', kind: 'guests', vmids: [101, 102, 201] },
    ],
    [
      'tags as a group, before the node',
      { [TAG]: ' shop, db ', [NODE]: 'pve1' },
      { kind: 'guests', tags: ['shop', 'db'] },
    ],
    [
      'a pool as a group',
      { [INSTANCE]: 'Homelab', [POOL]: ' pool-prod ' },
      { instance: 'Homelab', kind: 'guests', pool: 'pool-prod' },
    ],
    [
      'a tag and a pool as one group',
      { [TAG]: 'shop', [POOL]: 'pool-prod' },
      { kind: 'guests', tags: ['shop'], pool: 'pool-prod' },
    ],
    [
      'a node when the selectors are empty',
      { [TAG]: ' , ', [POOL]: ' ', [NODE]: 'pve1' },
      { kind: 'node', node: 'pve1' },
    ],
    [
      'a node',
      { [INSTANCE]: 'Homelab', [NODE]: 'pve1' },
      { instance: 'Homelab', kind: 'node', node: 'pve1' },
    ],
    [
      'a node without an instance',
      { [NODE]: 'pve1' },
      { kind: 'node', node: 'pve1' },
    ],
    [
      'an instance',
      { [INSTANCE]: 'pve.example.com:8006', 'backstage.io/other': 'x' },
      { instance: 'pve.example.com:8006', kind: 'instance' },
    ],
  ])('resolves %s', (_, annotations, expected) => {
    expect(resolveProxmoxTarget(annotations)).toEqual(expected);
  });

  it.each([
    [undefined],
    [{}],
    [{ 'backstage.io/managed-by-location': 'url:https://example.com' }],
    [{ [INSTANCE]: ' ', [NODE]: '' }],
  ])('rejects an entity without Proxmox annotations: %j', annotations => {
    expect(() => resolveProxmoxTarget(annotations)).toThrow(
      expect.objectContaining({
        name: 'NotFoundError',
        message: expect.stringContaining('no Proxmox annotations'),
      }),
    );
  });

  it.each(['abc', '0', '-5', '1.5', '10 0', '101, web', ',', '101;102'])(
    'rejects the invalid guest id "%s"',
    vmid => {
      expect(() => resolveProxmoxTarget({ [VMID]: vmid })).toThrow(
        expect.objectContaining({
          name: 'InputError',
          message: expect.stringContaining(`"proxmox.com/vmid"`),
        }),
      );
      expect(() => resolveProxmoxTarget({ [VMID]: vmid })).toThrow(vmid);
    },
  );

  it('decides who belongs to a group', () => {
    const guest = {
      vmid: 101,
      tags: ['Shop', 'web'],
      pool: 'pool-prod',
      template: false,
    };
    const template = { ...guest, template: true };

    // Named ids are taken as they are, templates included.
    expect(isGroupMember({ vmids: [101, 102] }, template)).toBe(true);
    expect(isGroupMember({ vmids: [102] }, guest)).toBe(false);

    // One matching tag is enough, whatever its case; templates are left out.
    expect(isGroupMember({ tags: ['db', 'shop'] }, guest)).toBe(true);
    expect(isGroupMember({ tags: ['db'] }, guest)).toBe(false);
    expect(isGroupMember({ tags: ['shop'] }, template)).toBe(false);
    expect(isGroupMember({ tags: ['shop'] }, { ...guest, tags: [] })).toBe(
      false,
    );

    // Pools are compared exactly, and a tag next to one has to match too.
    expect(isGroupMember({ pool: 'pool-prod' }, guest)).toBe(true);
    expect(isGroupMember({ pool: 'Pool-Prod' }, guest)).toBe(false);
    expect(
      isGroupMember({ pool: 'pool-prod' }, { ...guest, pool: undefined }),
    ).toBe(false);
    expect(isGroupMember({ tags: ['shop'], pool: 'pool-prod' }, guest)).toBe(
      true,
    );
    expect(isGroupMember({ tags: ['shop'], pool: 'pool-dev' }, guest)).toBe(
      false,
    );
    expect(isGroupMember({ tags: ['db'], pool: 'pool-prod' }, guest)).toBe(
      false,
    );
  });
});
