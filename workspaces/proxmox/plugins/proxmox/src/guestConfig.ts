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

/** The complete configuration of a guest, as Proxmox reports it. */
export type GuestConfig = Record<string, string | number>;

/** A disk of a virtual machine, or the root or a mount point of a container. */
export type GuestDisk = {
  /** The configuration key, for example `scsi0` or `rootfs`. */
  key: string;
  storage?: string;
  volume?: string;
  size?: string;
  /** Where a container mounts the volume. */
  mountPoint?: string;
  /** `cdrom` for a CD/DVD drive. */
  media?: string;
  /** The options the plugin has no dedicated column for. */
  options: string;
};

/** A network device of a guest. */
export type GuestNetworkDevice = {
  /** The configuration key, for example `net0`. */
  key: string;
  /** The device model of a virtual machine, or the type of a container. */
  model?: string;
  /** The interface name inside a container. */
  name?: string;
  mac?: string;
  bridge?: string;
  vlan?: string;
  ip?: string;
  firewall: boolean;
  options: string;
};

/** A configuration value with a readable label. */
export type GuestSetting = { key: string; label: string; value: string };

const DISK_KEY =
  /^(?:(?:scsi|virtio|sata|ide|unused)\d+|efidisk\d+|tpmstate\d+|rootfs|mp\d+)$/;
const NET_KEY = /^net\d+$/;
const MAC = /^(?:[0-9a-f]{2}:){5}[0-9a-f]{2}$/i;

const SETTINGS: Array<[key: string, label: string]> = [
  ['name', 'Name'],
  ['hostname', 'Hostname'],
  ['description', 'Description'],
  ['ostype', 'OS type'],
  ['arch', 'Architecture'],
  ['sockets', 'Sockets'],
  ['cores', 'Cores'],
  ['cpu', 'CPU type'],
  ['cpulimit', 'CPU limit'],
  ['memory', 'Memory'],
  ['balloon', 'Minimum memory'],
  ['swap', 'Swap'],
  ['bios', 'BIOS'],
  ['machine', 'Machine'],
  ['scsihw', 'SCSI controller'],
  ['boot', 'Boot order'],
  ['onboot', 'Start at boot'],
  ['agent', 'QEMU guest agent'],
  ['unprivileged', 'Unprivileged'],
  ['features', 'Features'],
  ['protection', 'Protection'],
  ['nameserver', 'DNS servers'],
  ['searchdomain', 'DNS domain'],
];

const MEBIBYTE_KEYS = new Set(['memory', 'balloon', 'swap']);
const SWITCH_KEYS = new Set(['onboot', 'unprivileged', 'protection']);

/** Sorts `scsi2` before `scsi10`, and keeps unrelated keys alphabetical. */
function byKey(a: { key: string }, b: { key: string }): number {
  return a.key.localeCompare(b.key, 'en', { numeric: true });
}

/**
 * Splits a Proxmox property string such as `local:vm-1-disk-0,size=4G` into
 * its leading value, when it has one, and its `key=value` options.
 */
function parsePropertyString(value: string | number) {
  const options = new Map<string, string>();
  let first: string | undefined;
  String(value)
    .split(',')
    .map(part => part.trim())
    .filter(Boolean)
    .forEach((part, index) => {
      const separator = part.indexOf('=');
      if (separator === -1) {
        if (index === 0) {
          first = part;
        } else {
          options.set(part, '');
        }
      } else {
        options.set(part.slice(0, separator), part.slice(separator + 1));
      }
    });
  return { first, options };
}

function remaining(options: Map<string, string>, used: string[]): string {
  return [...options]
    .filter(([key]) => !used.includes(key))
    .map(([key, value]) => (value === '' ? key : `${key}=${value}`))
    .join(', ');
}

/** The disks of a virtual machine or the root and mount points of a container. */
export function parseGuestDisks(config: GuestConfig): GuestDisk[] {
  return Object.entries(config)
    .filter(([key]) => DISK_KEY.test(key))
    .map(([key, value]) => {
      const { first, options } = parsePropertyString(value);
      // The volume is the leading value, or `file=`/`volume=` when spelled out.
      const volume = first ?? options.get('file') ?? options.get('volume');
      const separator = volume?.indexOf(':') ?? -1;
      // A volume without a storage is `none` or a path on the host.
      const storage =
        volume && separator > 0 && !volume.startsWith('/')
          ? volume.slice(0, separator)
          : undefined;
      return {
        key,
        storage,
        volume: storage ? volume!.slice(separator + 1) : volume,
        size: options.get('size'),
        mountPoint: key === 'rootfs' ? '/' : options.get('mp'),
        media: options.get('media'),
        options: remaining(options, ['file', 'volume', 'size', 'mp', 'media']),
      };
    })
    .sort(byKey);
}

/** The network devices of a virtual machine or container. */
export function parseGuestNetworkDevices(
  config: GuestConfig,
): GuestNetworkDevice[] {
  return Object.entries(config)
    .filter(([key]) => NET_KEY.test(key))
    .map(([key, value]) => {
      const { options } = parsePropertyString(value);
      // A virtual machine names its model as the key of the MAC address:
      // `virtio=BC:24:11:44:BF:F0`. A container uses `type` and `hwaddr`.
      const modelEntry = [...options].find(([, v]) => MAC.test(v));
      const isContainer = options.has('hwaddr') || options.has('type');
      const used = ['bridge', 'tag', 'firewall', 'name', 'ip'];
      let model: string | undefined;
      let mac: string | undefined;
      if (isContainer) {
        model = options.get('type');
        mac = options.get('hwaddr');
        used.push('type', 'hwaddr');
      } else if (modelEntry) {
        [model, mac] = modelEntry;
        used.push(model);
      } else {
        model = options.get('model');
        mac = options.get('macaddr');
        used.push('model', 'macaddr');
      }
      return {
        key,
        model,
        name: options.get('name'),
        mac,
        bridge: options.get('bridge'),
        vlan: options.get('tag'),
        ip: options.get('ip'),
        firewall: options.get('firewall') === '1',
        options: remaining(options, used),
      };
    })
    .sort(byKey);
}

/** The general settings worth showing first, in a fixed order. */
export function parseGuestSettings(config: GuestConfig): GuestSetting[] {
  return SETTINGS.filter(([key]) => config[key] !== undefined).map(
    ([key, label]) => {
      const raw = String(config[key]);
      let value = raw;
      if (MEBIBYTE_KEYS.has(key) && /^\d+$/.test(raw)) {
        value = `${raw} MiB`;
      } else if (SWITCH_KEYS.has(key)) {
        value = raw === '1' ? 'Yes' : 'No';
      }
      return { key, label, value };
    },
  );
}

/** Every configuration key and value, sorted by key. */
export function listGuestConfig(
  config: GuestConfig,
): Array<{ key: string; value: string }> {
  return Object.entries(config)
    .map(([key, value]) => ({ key, value: String(value) }))
    .sort(byKey);
}
