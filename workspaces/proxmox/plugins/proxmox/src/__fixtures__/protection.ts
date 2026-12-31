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

import { ProxmoxGuestProtection } from '@backstage-community/plugin-proxmox-common';

/** The moment the tests take for "now", in seconds since the epoch. */
export const PROTECTION_NOW = 1_800_000_000;
const HOUR = 3600;
const DAY = 24 * HOUR;

/** A virtual machine with snapshots, a backup schedule and its archives. */
export const protectedGuest: ProxmoxGuestProtection = {
  type: 'vm',
  vmid: 100,
  name: 'web-01',
  template: false,
  snapshots: [
    {
      name: 'before-upgrade',
      time: PROTECTION_NOW - 3 * HOUR,
      parent: 'clean',
      withMemory: true,
    },
    {
      name: 'clean',
      time: PROTECTION_NOW - 30 * DAY,
      description: 'Fresh install',
    },
  ],
  // A nightly schedule: twelve archives, the newest five hours old.
  backups: Array.from({ length: 12 }, (_, night) => ({
    volumeId: `nas:backup/vm/100/night-${night}`,
    storage: 'nas',
    time: PROTECTION_NOW - 5 * HOUR - night * DAY,
    size: 2 * 1024 ** 3,
    format: 'pbs-vm',
    ...(night === 0 ? { verification: 'ok' } : {}),
    ...(night === 1 ? { protected: true, notes: 'before the migration' } : {}),
  })),
  backupJob: true,
  warnings: [],
};

/** A container nobody ever took care of. */
export const unprotectedGuest: ProxmoxGuestProtection = {
  type: 'container',
  vmid: 201,
  name: 'cache-01',
  template: false,
  snapshots: [],
  backups: [],
  backupJob: false,
  warnings: [],
};

/** A guest of which only one storage could be read. */
export const partlyReadable: ProxmoxGuestProtection = {
  type: 'vm',
  vmid: 100,
  name: 'web-01',
  template: false,
  snapshots: [],
  backups: [
    {
      volumeId: 'local:backup/vzdump-qemu-100.vma.zst',
      storage: 'local',
      time: PROTECTION_NOW - 3 * DAY,
      format: 'vma.zst',
    },
  ],
  warnings: [
    {
      part: 'snapshots',
      message: 'The snapshots could not be read: not permitted',
    },
    {
      part: 'backups',
      message:
        'The backups in the storage "nas" could not be read: storage nas is not online',
    },
    {
      part: 'backup-job',
      message:
        'Whether a backup job covers the guest could not be read: not permitted',
    },
  ],
};
