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
  createInventory,
  HOMELAB,
  SECRET,
  shopProxmox,
} from './__testUtils__/inventory';

const VM = '/nodes/pve1/qemu/101';
const CONTAINER = '/nodes/pve1/lxc/201';

const AGENT_INTERFACES = {
  data: {
    result: [
      {
        name: 'lo',
        'hardware-address': '00:00:00:00:00:00',
        'ip-addresses': [
          { 'ip-address': '127.0.0.1', 'ip-address-type': 'ipv4', prefix: 8 },
        ],
      },
      {
        name: 'eth0',
        'hardware-address': 'bc:24:11:44:bf:f0',
        'ip-addresses': [
          { 'ip-address': '10.0.0.5', 'ip-address-type': 'ipv4', prefix: 24 },
          { 'ip-address': 'fe80::1', 'ip-address-type': 'ipv6', prefix: 64 },
        ],
      },
      { name: 'eth1', 'hardware-address': 'bc:24:11:00:00:01' },
    ],
  },
};

function setup() {
  const proxmox = shopProxmox();
  const { guestInfo } = createInventory({
    connections: [HOMELAB],
    proxmox: { Homelab: proxmox },
  });
  const calls = () =>
    proxmox.requests
      .map(r => r.path)
      .filter(path => path !== '/cluster/resources');
  return { proxmox, guestInfo, calls };
}

describe('ProxmoxGuestInfoService', () => {
  it('reads addresses, hostname and operating system from the agent of a virtual machine', async () => {
    const { proxmox, guestInfo, calls } = setup();
    proxmox
      .on('GET', `${VM}/config`, { data: { agent: '1,fstrim_cloned_disks=1' } })
      .on('GET', `${VM}/agent/network-get-interfaces`, AGENT_INTERFACES)
      .on('GET', `${VM}/agent/get-osinfo`, {
        data: {
          result: {
            name: 'Debian GNU/Linux',
            'pretty-name': 'Debian GNU/Linux 12 (bookworm)',
            version: '12 (bookworm)',
            'kernel-release': '6.1.0-18-amd64',
          },
        },
      })
      .on('GET', `${VM}/agent/get-host-name`, {
        data: { result: { 'host-name': 'web-01.example.com' } },
      });

    await expect(guestInfo.getGuestInfo({ vmid: 101 })).resolves.toEqual({
      type: 'vm',
      vmid: 101,
      name: 'web-01',
      // Without the loopback interface; an interface without address stays.
      interfaces: [
        {
          name: 'eth0',
          macAddress: 'bc:24:11:44:bf:f0',
          addresses: ['10.0.0.5/24', 'fe80::1/64'],
        },
        { name: 'eth1', macAddress: 'bc:24:11:00:00:01', addresses: [] },
      ],
      hostname: 'web-01.example.com',
      os: 'Debian GNU/Linux 12 (bookworm)',
      kernel: '6.1.0-18-amd64',
    });
    // Nothing but reads.
    expect(proxmox.requests.every(r => r.method === 'GET')).toBe(true);
    expect(calls()).toEqual([
      `${VM}/config`,
      `${VM}/agent/network-get-interfaces`,
      `${VM}/agent/get-osinfo`,
      `${VM}/agent/get-host-name`,
    ]);

    // What the agent does not answer is left out; "enabled=1" enables too.
    proxmox
      .on('GET', `${VM}/config`, { data: { agent: 'enabled=1' } })
      .on('GET', `${VM}/agent/get-osinfo`, {
        status: 500,
        raw: 'Agent error: The command guest-get-osinfo has been disabled',
      })
      .on('GET', `${VM}/agent/get-host-name`, {
        data: { result: {} },
      });
    const partial = await guestInfo.getGuestInfo({ vmid: 101 });
    expect(partial.interfaces).toHaveLength(2);
    expect(partial).not.toHaveProperty('os');
    expect(partial).not.toHaveProperty('kernel');
    expect(partial).not.toHaveProperty('hostname');
    expect(partial).not.toHaveProperty('unavailable');

    // Windows has no pretty name; name and version stand in.
    proxmox.on('GET', `${VM}/agent/get-osinfo`, {
      data: { result: { name: 'Microsoft Windows', version: 'Server 2022' } },
    });
    expect((await guestInfo.getGuestInfo({ vmid: 101 })).os).toBe(
      'Microsoft Windows Server 2022',
    );
  });

  it('reads the interfaces of a container from Proxmox, in the old and the new form', async () => {
    const { proxmox, guestInfo, calls } = setup();
    proxmox.on('GET', `${CONTAINER}/interfaces`, {
      data: [
        { name: 'lo', hwaddr: '00:00:00:00:00:00', inet: '127.0.0.1/8' },
        {
          name: 'eth0',
          hwaddr: 'bc:24:11:aa:bb:cc',
          inet: '10.0.0.7/24',
          inet6: 'fe80::2/64',
        },
      ],
    });
    await expect(guestInfo.getGuestInfo({ vmid: 201 })).resolves.toEqual({
      type: 'container',
      vmid: 201,
      name: 'cache-01',
      interfaces: [
        {
          name: 'eth0',
          macAddress: 'bc:24:11:aa:bb:cc',
          addresses: ['10.0.0.7/24', 'fe80::2/64'],
        },
      ],
    });
    // One request, and none to an agent.
    expect(calls()).toEqual([`${CONTAINER}/interfaces`]);

    proxmox.on('GET', `${CONTAINER}/interfaces`, {
      data: [
        {
          name: 'eth0',
          'hardware-address': 'bc:24:11:aa:bb:cc',
          inet: '10.0.0.7/24',
          'ip-addresses': [
            { 'ip-address': '10.0.0.7', prefix: 24 },
            { 'ip-address': '10.0.0.8', prefix: 24 },
          ],
        },
      ],
    });
    expect((await guestInfo.getGuestInfo({ vmid: 201 })).interfaces).toEqual([
      {
        name: 'eth0',
        macAddress: 'bc:24:11:aa:bb:cc',
        addresses: ['10.0.0.7/24', '10.0.0.8/24'],
      },
    ]);
  });

  it('explains why there is nothing to report instead of failing', async () => {
    const { proxmox, guestInfo, calls } = setup();

    // Stopped guests and templates are not asked anything.
    for (const vmid of [102, 900]) {
      const stopped = await guestInfo.getGuestInfo({ vmid });
      expect(stopped.interfaces).toEqual([]);
      expect(stopped.unavailable?.reason).toBe('stopped');
    }
    expect((await guestInfo.getGuestInfo({ vmid: 102 })).unavailable).toEqual({
      reason: 'stopped',
      message: 'db-01 (102) is not running, so its addresses are not known',
    });
    expect(calls()).toEqual([]);

    // The agent is not enabled: it is not asked.
    for (const agent of [undefined, 0, '0', 'enabled=0', '0,type=virtio']) {
      proxmox.on('GET', `${VM}/config`, { data: { cores: 2, agent } });
      const disabled = await guestInfo.getGuestInfo({ vmid: 101 });
      expect(disabled.unavailable).toEqual({
        reason: 'agent-disabled',
        message: expect.stringContaining(
          'The QEMU guest agent is not enabled for web-01 (101)',
        ),
      });
    }
    expect(calls().filter(path => path.includes('/agent/'))).toEqual([]);

    // Enabled, but nothing answers inside the guest.
    proxmox
      .on('GET', `${VM}/config`, { data: { agent: 1 } })
      .on('GET', `${VM}/agent/network-get-interfaces`, {
        status: 500,
        raw: 'QEMU guest agent is not running',
      })
      .on('GET', `${VM}/agent/get-osinfo`, { status: 500, raw: 'no agent' })
      .on('GET', `${VM}/agent/get-host-name`, { status: 500, raw: 'no agent' });
    expect((await guestInfo.getGuestInfo({ vmid: 101 })).unavailable).toEqual({
      reason: 'agent-unreachable',
      message:
        'The QEMU guest agent of web-01 (101) does not answer. It has to be installed and running inside the virtual machine',
    });
    // A guest that hangs lets the command time out.
    proxmox.on('GET', `${VM}/agent/network-get-interfaces`, {
      status: 500,
      raw: "VM 101 qmp command 'guest-network-get-interfaces' failed - got timeout",
    });
    expect(
      (await guestInfo.getGuestInfo({ vmid: 101 })).unavailable?.reason,
    ).toBe('agent-unreachable');

    // The connection may not ask; the answer of Proxmox is not passed on.
    proxmox.on('GET', `${VM}/agent/network-get-interfaces`, {
      status: 403,
      raw: `Permission check failed (/vms/101, VM.GuestAgent.Audit) ${SECRET}`,
    });
    const forbidden = await guestInfo.getGuestInfo({ vmid: 101 });
    expect(forbidden.unavailable?.reason).toBe('not-permitted');
    expect(forbidden.unavailable?.message).toContain(
      'The Proxmox connection "Homelab" is not permitted to ask the QEMU guest agent of web-01 (101)',
    );
    expect(JSON.stringify(forbidden)).not.toContain(SECRET);

    proxmox.on('GET', `${CONTAINER}/interfaces`, { status: 403, raw: 'no' });
    expect(
      (await guestInfo.getGuestInfo({ vmid: 201 })).unavailable,
    ).toMatchObject({
      reason: 'not-permitted',
      message: expect.stringContaining('VM.Audit'),
    });
  });

  it('fails for a guest that does not exist and for failures that are not about the agent', async () => {
    const { proxmox, guestInfo } = setup();
    await expect(guestInfo.getGuestInfo({ vmid: 999 })).rejects.toMatchObject({
      name: 'NotFoundError',
      message:
        'Proxmox connection "Homelab" has no virtual machine or container with the id 999',
    });

    // The node is gone: that is not the guest's agent being silent.
    proxmox
      .on('GET', `${VM}/config`, { data: { agent: 1 } })
      .on('GET', `${VM}/agent/network-get-interfaces`, {
        status: 595,
        raw: 'no route to host',
      })
      .on('GET', `${VM}/agent/get-osinfo`, { status: 595, raw: 'no route' })
      .on('GET', `${VM}/agent/get-host-name`, { status: 595, raw: 'no route' });
    await expect(guestInfo.getGuestInfo({ vmid: 101 })).rejects.toThrow(
      /HTTP 595.*no route to host/,
    );
    proxmox.on('GET', `${CONTAINER}/interfaces`, {
      status: 500,
      raw: 'broken',
    });
    await expect(guestInfo.getGuestInfo({ vmid: 201 })).rejects.toThrow(
      /broken/,
    );
  });
});
