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

import { NotFoundError } from '@backstage/errors';
import {
  ProxmoxGuestBackup,
  ProxmoxGuestProtection,
  ProxmoxGuestProtectionWarning,
  ProxmoxGuestSnapshot,
} from '@backstage-community/plugin-proxmox-common';
import {
  isGuest,
  ProxmoxDetailsService,
  ProxmoxResource,
} from './ProxmoxDetailsService';

type SnapshotEntry = {
  name?: string;
  snaptime?: number;
  description?: string;
  parent?: string;
  vmstate?: number | boolean;
};

type StorageEntry = { storage?: string; enabled?: number; active?: number };

type BackupEntry = {
  volid?: string;
  ctime?: number;
  size?: number;
  format?: string;
  notes?: string;
  protected?: number | boolean;
  verification?: { state?: string };
};

/** A guest that Proxmox reports as not covered by any backup job. */
export type NotBackedUpEntry = { vmid?: number | string };

/** The path Proxmox lists the guests without a backup job under. */
export const NOT_BACKED_UP_PATH = '/cluster/backup-info/not-backed-up';

const newestFirst = (a: { time?: number }, b: { time?: number }) =>
  (b.time ?? 0) - (a.time ?? 0);

const reason = (error: unknown) => (error as Error)?.message ?? String(error);

/** Snapshots as the views list them, without the entry of the current state. */
function toSnapshots(
  entries: SnapshotEntry[] | undefined,
): ProxmoxGuestSnapshot[] {
  return (Array.isArray(entries) ? entries : [])
    .filter(entry => entry?.name && entry.name !== 'current')
    .map(entry => ({
      name: entry.name!,
      ...(entry.snaptime ? { time: entry.snaptime } : {}),
      ...(entry.description?.trim()
        ? { description: entry.description.trim() }
        : {}),
      ...(entry.parent ? { parent: entry.parent } : {}),
      ...(entry.vmstate ? { withMemory: true } : {}),
    }))
    .sort(newestFirst);
}

function toBackups(
  storage: string,
  entries: BackupEntry[] | undefined,
): ProxmoxGuestBackup[] {
  return (Array.isArray(entries) ? entries : [])
    .filter(entry => entry?.volid)
    .map(entry => ({
      volumeId: entry.volid!,
      storage,
      time: entry.ctime ?? 0,
      ...(entry.size !== undefined ? { size: entry.size } : {}),
      ...(entry.format ? { format: entry.format } : {}),
      ...(entry.notes?.trim() ? { notes: entry.notes.trim() } : {}),
      ...(entry.protected ? { protected: true } : {}),
      ...(entry.verification?.state
        ? { verification: entry.verification.state }
        : {}),
    }));
}

/**
 * Reads how a guest is protected: its snapshots, its backup archives, and
 * whether a backup job covers it. Each of the three is read on its own; one
 * that cannot be read is named in the answer and does not fail the others.
 */
export class ProxmoxGuestProtectionService {
  constructor(private readonly options: { details: ProxmoxDetailsService }) {}

  async getProtection(
    target: { instance?: string; vmid: number },
    options?: { fromAnnotations?: boolean },
  ): Promise<ProxmoxGuestProtection> {
    const { client, connection } = await this.options.details.connect(
      target.instance,
      options,
    );
    const resources =
      (await client.get<ProxmoxResource[]>('/cluster/resources', {
        type: 'vm',
      })) ?? [];
    const resource = resources.find(r => isGuest(r) && r.vmid === target.vmid);
    if (!resource || !resource.node) {
      throw new NotFoundError(
        `Proxmox connection "${connection.title}" has no virtual machine or container with the id ${target.vmid}`,
      );
    }

    const node = `/nodes/${encodeURIComponent(resource.node)}`;
    const warnings: ProxmoxGuestProtectionWarning[] = [];

    const readSnapshots = async () => {
      try {
        return toSnapshots(
          await client.get<SnapshotEntry[]>(
            `${node}/${resource.type}/${target.vmid}/snapshot`,
          ),
        );
      } catch (error) {
        warnings.push({
          part: 'snapshots',
          message: `The snapshots could not be read: ${reason(error)}`,
        });
        return [];
      }
    };

    const readBackups = async () => {
      let storages: StorageEntry[];
      try {
        storages =
          (await client.get<StorageEntry[]>(`${node}/storage`, {
            content: 'backup',
          })) ?? [];
      } catch (error) {
        warnings.push({
          part: 'backups',
          message: `The backup storages of the node "${
            resource.node
          }" could not be read: ${reason(error)}`,
        });
        return [];
      }
      const names = storages
        .filter(s => s.storage && s.enabled !== 0 && s.active !== 0)
        .map(s => s.storage!)
        .sort((a, b) => a.localeCompare(b));
      const perStorage = await Promise.all(
        names.map(async name => {
          try {
            return toBackups(
              name,
              await client.get<BackupEntry[]>(
                `${node}/storage/${encodeURIComponent(name)}/content`,
                { content: 'backup', vmid: target.vmid },
              ),
            );
          } catch (error) {
            return { name, error };
          }
        }),
      );
      const backups: ProxmoxGuestBackup[] = [];
      for (const result of perStorage) {
        if (Array.isArray(result)) {
          backups.push(...result);
        } else {
          warnings.push({
            part: 'backups',
            message: `The backups in the storage "${
              result.name
            }" could not be read: ${reason(result.error)}`,
          });
        }
      }
      return backups.sort(newestFirst);
    };

    const readBackupJob = async () => {
      try {
        const missing =
          (await client.get<NotBackedUpEntry[]>(NOT_BACKED_UP_PATH)) ?? [];
        return !missing.some(entry => Number(entry.vmid) === target.vmid);
      } catch (error) {
        warnings.push({
          part: 'backup-job',
          message: `Whether a backup job covers the guest could not be read: ${reason(
            error,
          )}`,
        });
        return undefined;
      }
    };

    const [snapshots, backups, backupJob] = await Promise.all([
      readSnapshots(),
      readBackups(),
      readBackupJob(),
    ]);

    const order = ['snapshots', 'backups', 'backup-job'];
    return {
      type: resource.type === 'lxc' ? 'container' : 'vm',
      vmid: target.vmid,
      ...(resource.name ? { name: resource.name } : {}),
      template: Boolean(resource.template),
      snapshots,
      backups,
      ...(backupJob === undefined ? {} : { backupJob }),
      warnings: warnings.sort(
        (a, b) =>
          order.indexOf(a.part) - order.indexOf(b.part) ||
          a.message.localeCompare(b.message),
      ),
    };
  }
}
