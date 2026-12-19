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

import { resolveProxmoxTarget } from './resolveTarget';

const INSTANCE = 'proxmox.com/instance';
const NODE = 'proxmox.com/node';
const VMID = 'proxmox.com/vmid';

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

  it.each(['abc', '0', '-5', '1.5', '10 0'])(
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
});
