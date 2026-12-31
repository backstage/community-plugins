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

import { ProxmoxGuestInfo } from '@backstage-community/plugin-proxmox-common';

/** A virtual machine whose QEMU guest agent answers everything. */
export const vmGuestInfo: ProxmoxGuestInfo = {
  type: 'vm',
  vmid: 100,
  name: 'web-01',
  interfaces: [
    {
      name: 'eth0',
      macAddress: 'bc:24:11:44:bf:f0',
      addresses: [
        '10.0.0.5/24',
        '2001:db8::5/64',
        'fe80::be24:11ff:fe44:bff0/64',
      ],
    },
    { name: 'eth1', macAddress: 'bc:24:11:00:00:01', addresses: [] },
    { name: 'docker0', addresses: ['172.17.0.1/16', '169.254.10.1/16'] },
  ],
  hostname: 'web-01.example.com',
  os: 'Debian GNU/Linux 12 (bookworm)',
  kernel: '6.1.0-18-amd64',
};

/** A container: interfaces, and nothing an agent would add. */
export const containerGuestInfo: ProxmoxGuestInfo = {
  type: 'container',
  vmid: 201,
  name: 'cache-01',
  interfaces: [
    {
      name: 'eth0',
      macAddress: 'bc:24:11:aa:bb:cc',
      addresses: ['10.0.0.7/24'],
    },
  ],
};

/** A virtual machine that could be asked, if its agent were enabled. */
export const agentDisabledInfo: ProxmoxGuestInfo = {
  type: 'vm',
  vmid: 100,
  name: 'web-01',
  interfaces: [],
  unavailable: {
    reason: 'agent-disabled',
    message:
      'The QEMU guest agent is not enabled for web-01 (100). Enable it in the options of the virtual machine and install it in the guest to see its addresses here',
  },
};
