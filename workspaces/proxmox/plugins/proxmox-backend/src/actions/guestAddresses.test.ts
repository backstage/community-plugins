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
import { setupActions } from '../__testUtils__/actionHarness';
import { usableAddresses } from './guestAddresses';

const AGENT = '/nodes/pve/qemu/101/agent/network-get-interfaces';

const agentInterfaces = (...addresses: Array<[string, number]>) => ({
  data: {
    result: [
      {
        name: 'lo',
        'ip-addresses': [{ 'ip-address': '127.0.0.1', prefix: 8 }],
      },
      {
        name: 'eth0',
        'hardware-address': 'bc:24:11:00:00:01',
        'ip-addresses': addresses.map(([address, prefix]) => ({
          'ip-address': address,
          prefix,
        })),
      },
    ],
  },
});

describe('proxmox:wait-for-guest-addresses', () => {
  it('waits for the guest agent of a virtual machine and returns its addresses, IPv4 first', async () => {
    let asked = 0;
    const proxmox = FakeProxmox.create().on('GET', AGENT, () => {
      asked++;
      if (asked <= 2) {
        return { status: 500, raw: 'QEMU guest agent is not running' };
      }
      if (asked === 3) {
        // Up, but without an address anybody could use yet.
        return agentInterfaces(['fe80::be24:11ff:fe00:1', 64]);
      }
      return agentInterfaces(
        ['fe80::be24:11ff:fe00:1', 64],
        ['2001:db8::5', 64],
        ['10.0.0.5', 24],
      );
    });
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('wait-for-guest-addresses', {
      node: 'pve',
      vmid: 101,
    });

    expect(output).toEqual({
      connectionTitle: expect.any(String),
      node: 'pve',
      vmid: 101,
      ipAddress: '10.0.0.5',
      ipAddresses: ['10.0.0.5', '2001:db8::5'],
    });
    expect(asked).toBe(4);
  });

  it('reads the interfaces of a container without the guest agent', async () => {
    const proxmox = FakeProxmox.create().on(
      'GET',
      '/nodes/pve/lxc/201/interfaces',
      {
        data: [
          { name: 'lo', inet: '127.0.0.1/8', inet6: '::1/128' },
          {
            name: 'eth0',
            hwaddr: 'bc:24:11:00:00:02',
            inet6: '2001:db8::7/64',
          },
        ],
      },
    );
    const { invoke } = setupActions({ proxmox });

    const { output } = await invoke('wait-for-guest-addresses', {
      node: 'pve',
      vmid: 201,
      type: 'container',
    });

    // No IPv4 address: the IPv6 address is the one to use.
    expect(output).toMatchObject({
      ipAddress: '2001:db8::7',
      ipAddresses: ['2001:db8::7'],
    });
    expect(proxmox.requests.map(request => request.path)).toEqual([
      '/nodes/pve/lxc/201/interfaces',
    ]);
  });

  it('gives up after the timeout and says what the guest needs, but fails at once when it is not permitted', async () => {
    let asked = 0;
    const silent = FakeProxmox.create().on('GET', AGENT, () => {
      asked++;
      return { status: 500, raw: 'QEMU guest agent is not running' };
    });

    await expect(
      setupActions({ proxmox: silent }).invoke('wait-for-guest-addresses', {
        node: 'pve',
        vmid: 101,
        timeoutSeconds: 12,
      }),
    ).rejects.toThrow(
      /VM 101 on node pve did not report an IP address within 12 seconds\. A virtual machine reports its addresses through the QEMU guest agent.*Last answer of Proxmox: .*guest agent is not running/,
    );
    // Every five seconds for twelve seconds.
    expect(asked).toBe(3);

    let refused = 0;
    const forbidden = FakeProxmox.create().on('GET', AGENT, () => {
      refused++;
      return { status: 403, raw: 'Permission check failed' };
    });
    await expect(
      setupActions({ proxmox: forbidden }).invoke('wait-for-guest-addresses', {
        node: 'pve',
        vmid: 101,
      }),
    ).rejects.toThrow(/Permission check failed/);
    expect(refused).toBe(1);
  });

  it('passes a dry run without asking Proxmox, and refuses an id that is none', async () => {
    const proxmox = FakeProxmox.create();
    const { invoke } = setupActions({ proxmox });

    // What the scaffolder substitutes for the outputs of a skipped step.
    const { output } = await invoke('wait-for-guest-addresses', {
      node: '<example>',
      vmid: 0,
    });
    expect(output).toMatchObject({ ipAddress: '<example>', ipAddresses: [] });

    await expect(
      invoke('wait-for-guest-addresses', { node: 'pve', vmid: 7 }),
    ).rejects.toThrow('"vmid" must be the id of a Proxmox guest');
    expect(proxmox.requests).toEqual([]);
  });

  it('leaves out addresses nobody can reach the guest at', () => {
    expect(
      usableAddresses([
        { name: 'lo', 'ip-addresses': [{ 'ip-address': '127.0.0.1' }] },
        {
          name: 'eth0',
          'ip-addresses': [
            { 'ip-address': '169.254.3.4', prefix: 16 },
            { 'ip-address': 'fe80::1', prefix: 64 },
            { 'ip-address': 'fd00::9', prefix: 64 },
            { 'ip-address': '192.168.1.9', prefix: 24 },
          ],
        },
        { name: 'eth1', 'ip-addresses': [{ 'ip-address': '192.168.1.9' }] },
      ]),
    ).toEqual(['192.168.1.9', 'fd00::9']);
    expect(usableAddresses(undefined)).toEqual([]);
    expect(usableAddresses({ unexpected: true })).toEqual([]);
  });
});
