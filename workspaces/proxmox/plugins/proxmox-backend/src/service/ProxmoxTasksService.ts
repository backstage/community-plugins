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
  ProxmoxTask,
  ProxmoxTaskList,
} from '@backstage-community/plugin-proxmox-common';
import {
  isGuest,
  ProxmoxDetailsService,
  ProxmoxResource,
} from './ProxmoxDetailsService';

/** How many tasks a list holds. */
export const TASK_LIMIT = 25;

type TaskEntry = {
  upid?: string;
  type?: string;
  id?: string | number;
  user?: string;
  node?: string;
  starttime?: number;
  endtime?: number;
  status?: string;
};

/** What the tasks are asked of: a guest, or a node. */
export type ProxmoxTasksTarget = { instance?: string } & (
  | { kind: 'guest'; vmid: number }
  | { kind: 'node'; node: string }
);

/** A task as the views list it. */
export function toTask(entry: TaskEntry, node: string): ProxmoxTask {
  const status = entry.status?.trim();
  let outcome: ProxmoxTask['outcome'] = 'failed';
  if (!entry.endtime && !status) {
    outcome = 'running';
  } else if (status === 'OK') {
    outcome = 'ok';
  } else if (status?.startsWith('WARNINGS')) {
    outcome = 'warning';
  }
  const subject = String(entry.id ?? '');
  return {
    id: entry.upid ?? '',
    type: entry.type ?? 'unknown',
    ...(subject ? { subject } : {}),
    ...(entry.user ? { user: entry.user } : {}),
    node: entry.node ?? node,
    startTime: entry.starttime ?? 0,
    ...(entry.endtime ? { endTime: entry.endtime } : {}),
    outcome,
    ...(outcome === 'warning' || outcome === 'failed'
      ? { message: status || 'The task ended without a result' }
      : {}),
  };
}

/**
 * Reads the most recent Proxmox tasks of a guest or node: what was done, by
 * whom, and how it ended.
 */
export class ProxmoxTasksService {
  constructor(private readonly options: { details: ProxmoxDetailsService }) {}

  async getTasks(
    target: ProxmoxTasksTarget,
    options?: { errorsOnly?: boolean; fromAnnotations?: boolean },
  ): Promise<ProxmoxTaskList> {
    const { client, connection } = await this.options.details.connect(
      target.instance,
      options,
    );
    const errorsOnly = Boolean(options?.errorsOnly);
    // Also for a node: Proxmox answers a node it does not know with a failed
    // name lookup instead of saying that there is none.
    const resources =
      (await client.get<ProxmoxResource[]>(
        '/cluster/resources',
        target.kind === 'guest' ? { type: 'vm' } : { type: 'node' },
      )) ?? [];

    let scope: Pick<ProxmoxTaskList, 'type' | 'vmid' | 'node'>;
    if (target.kind === 'guest') {
      const guest = resources.find(r => isGuest(r) && r.vmid === target.vmid);
      if (!guest || !guest.node) {
        throw new NotFoundError(
          `Proxmox connection "${connection.title}" has no virtual machine or container with the id ${target.vmid}`,
        );
      }
      scope = {
        type: guest.type === 'lxc' ? 'container' : 'vm',
        vmid: target.vmid,
        node: guest.node,
      };
    } else {
      if (!resources.some(r => r.type === 'node' && r.node === target.node)) {
        throw new NotFoundError(
          `Proxmox connection "${connection.title}" has no node named "${target.node}"`,
        );
      }
      scope = { type: 'node', node: target.node };
    }

    const entries =
      (await client.get<TaskEntry[]>(
        `/nodes/${encodeURIComponent(scope.node)}/tasks`,
        {
          limit: TASK_LIMIT,
          // Finished tasks and those that still run.
          source: 'all',
          ...(scope.vmid === undefined ? {} : { vmid: scope.vmid }),
          ...(errorsOnly ? { errors: 1 } : {}),
        },
      )) ?? [];

    return {
      ...scope,
      errorsOnly,
      tasks: entries
        .filter(entry => entry?.upid)
        .map(entry => toTask(entry, scope.node))
        .sort((a, b) => b.startTime - a.startTime)
        .slice(0, TASK_LIMIT),
    };
  }
}
