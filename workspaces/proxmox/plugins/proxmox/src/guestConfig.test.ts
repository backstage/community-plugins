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
  listGuestConfig,
  parseGuestDisks,
  parseGuestNetworkDevices,
  parseGuestSettings,
} from './guestConfig';

const vm = {
  name: 'web-01',
  description: 'Shop frontend',
  ostype: 'l26',
  cores: 2,
  sockets: 1,
  memory: '2048',
  boot: 'order=scsi0;net0',
  onboot: 1,
  agent: '1,fstrim_cloned_disks=1',
  scsihw: 'virtio-scsi-single',
  scsi0: 'local-lvm:vm-100-disk-0,iothread=1,size=32G,ssd=1',
  scsi10: 'tank:vm-100-disk-2,size=1T',
  scsi2: 'file=ceph:vm-100-disk-1,size=500G,backup=0',
  ide2: 'local:iso/debian-12.iso,media=cdrom,size=650M',
  sata0: 'none,media=cdrom',
  efidisk0: 'local-lvm:vm-100-disk-9,efitype=4m,size=4M',
  net0: 'virtio=BC:24:11:44:BF:F0,bridge=vmbr0,firewall=1,tag=20',
  net1: 'e1000=AA:BB:CC:DD:EE:FF,bridge=vmbr1,link_down=1',
  smbios1: 'uuid=1086e32f-9670-450c-b683-421089252b4d',
  digest: '1793375d4e651e83999f432247c2b758199b0f55',
};

const container = {
  hostname: 'cache-01',
  ostype: 'debian',
  arch: 'amd64',
  cores: 1,
  memory: 512,
  swap: 256,
  unprivileged: 1,
  features: 'nesting=1',
  rootfs: 'local:201/vm-201-disk-0.raw,size=4G',
  mp0: 'tank:subvol-201-disk-1,mp=/var/lib/data,backup=1,size=8G',
  mp1: '/mnt/host,mp=/mnt/shared,ro=1',
  net0: 'name=eth0,bridge=vmbr0,ip=dhcp,hwaddr=BC:24:11:00:02:01,type=veth',
  net1: 'name=eth1,bridge=vmbr1,ip=10.0.0.5/24,gw=10.0.0.1,hwaddr=BC:24:11:00:02:02,tag=30,firewall=1,type=veth',
};

describe('guestConfig', () => {
  it('parses the disks of a virtual machine in natural order', () => {
    expect(parseGuestDisks(vm)).toEqual([
      {
        key: 'efidisk0',
        storage: 'local-lvm',
        volume: 'vm-100-disk-9',
        size: '4M',
        mountPoint: undefined,
        media: undefined,
        options: 'efitype=4m',
      },
      {
        key: 'ide2',
        storage: 'local',
        volume: 'iso/debian-12.iso',
        size: '650M',
        mountPoint: undefined,
        media: 'cdrom',
        options: '',
      },
      {
        key: 'sata0',
        storage: undefined,
        volume: 'none',
        size: undefined,
        mountPoint: undefined,
        media: 'cdrom',
        options: '',
      },
      {
        key: 'scsi0',
        storage: 'local-lvm',
        volume: 'vm-100-disk-0',
        size: '32G',
        mountPoint: undefined,
        media: undefined,
        options: 'iothread=1, ssd=1',
      },
      {
        key: 'scsi2',
        storage: 'ceph',
        volume: 'vm-100-disk-1',
        size: '500G',
        mountPoint: undefined,
        media: undefined,
        options: 'backup=0',
      },
      expect.objectContaining({ key: 'scsi10', storage: 'tank', size: '1T' }),
    ]);
  });

  it('parses the root and mount points of a container', () => {
    expect(parseGuestDisks(container)).toEqual([
      {
        key: 'mp0',
        storage: 'tank',
        volume: 'subvol-201-disk-1',
        size: '8G',
        mountPoint: '/var/lib/data',
        media: undefined,
        options: 'backup=1',
      },
      {
        key: 'mp1',
        storage: undefined,
        volume: '/mnt/host',
        size: undefined,
        mountPoint: '/mnt/shared',
        media: undefined,
        options: 'ro=1',
      },
      {
        key: 'rootfs',
        storage: 'local',
        volume: '201/vm-201-disk-0.raw',
        size: '4G',
        mountPoint: '/',
        media: undefined,
        options: '',
      },
    ]);
  });

  it('parses the network devices of virtual machines and containers', () => {
    expect(parseGuestNetworkDevices(vm)).toEqual([
      {
        key: 'net0',
        model: 'virtio',
        name: undefined,
        mac: 'BC:24:11:44:BF:F0',
        bridge: 'vmbr0',
        vlan: '20',
        ip: undefined,
        firewall: true,
        options: '',
      },
      {
        key: 'net1',
        model: 'e1000',
        name: undefined,
        mac: 'AA:BB:CC:DD:EE:FF',
        bridge: 'vmbr1',
        vlan: undefined,
        ip: undefined,
        firewall: false,
        options: 'link_down=1',
      },
    ]);

    expect(parseGuestNetworkDevices(container)).toEqual([
      {
        key: 'net0',
        model: 'veth',
        name: 'eth0',
        mac: 'BC:24:11:00:02:01',
        bridge: 'vmbr0',
        vlan: undefined,
        ip: 'dhcp',
        firewall: false,
        options: '',
      },
      {
        key: 'net1',
        model: 'veth',
        name: 'eth1',
        mac: 'BC:24:11:00:02:02',
        bridge: 'vmbr1',
        vlan: '30',
        ip: '10.0.0.5/24',
        firewall: true,
        options: 'gw=10.0.0.1',
      },
    ]);

    expect(parseGuestNetworkDevices({ cores: 1 })).toEqual([]);
    expect(parseGuestDisks({ cores: 1 })).toEqual([]);
  });

  it('labels the general settings and lists every key', () => {
    expect(parseGuestSettings(vm)).toEqual([
      { key: 'name', label: 'Name', value: 'web-01' },
      { key: 'description', label: 'Description', value: 'Shop frontend' },
      { key: 'ostype', label: 'OS type', value: 'l26' },
      { key: 'sockets', label: 'Sockets', value: '1' },
      { key: 'cores', label: 'Cores', value: '2' },
      { key: 'memory', label: 'Memory', value: '2048 MiB' },
      { key: 'scsihw', label: 'SCSI controller', value: 'virtio-scsi-single' },
      { key: 'boot', label: 'Boot order', value: 'order=scsi0;net0' },
      { key: 'onboot', label: 'Start at boot', value: 'Yes' },
      {
        key: 'agent',
        label: 'QEMU guest agent',
        value: '1,fstrim_cloned_disks=1',
      },
    ]);
    expect(parseGuestSettings(container)).toEqual(
      expect.arrayContaining([
        { key: 'hostname', label: 'Hostname', value: 'cache-01' },
        { key: 'memory', label: 'Memory', value: '512 MiB' },
        { key: 'swap', label: 'Swap', value: '256 MiB' },
        { key: 'unprivileged', label: 'Unprivileged', value: 'Yes' },
      ]),
    );

    // Nothing is left out of the complete list, known or not.
    const all = listGuestConfig(vm);
    expect(all).toHaveLength(Object.keys(vm).length);
    expect(all).toContainEqual({
      key: 'smbios1',
      value: 'uuid=1086e32f-9670-450c-b683-421089252b4d',
    });
    expect(all.map(entry => entry.key).slice(0, 4)).toEqual([
      'agent',
      'boot',
      'cores',
      'description',
    ]);
  });
});
