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

import { InputError, NotFoundError } from '@backstage/errors';
import {
  PROXMOX_POWER_ACTIONS,
  ProxmoxPowerAction,
  ProxmoxPowerResult,
} from '@backstage-community/plugin-proxmox-common';
import {
  isGuest,
  ProxmoxDetailsService,
  ProxmoxResource,
} from './ProxmoxDetailsService';

/** How long a power request waits for its Proxmox task before it answers. */
const WAIT_MS = 10_000;
const POLL_INTERVAL_MS = 500;

const defaultSleep = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

/** Checks what a caller sent as the action of a power request. */
export function parsePowerAction(value: unknown): ProxmoxPowerAction {
  if (
    typeof value !== 'string' ||
    !(PROXMOX_POWER_ACTIONS as readonly string[]).includes(value)
  ) {
    throw new InputError(
      `The power action must be one of ${PROXMOX_POWER_ACTIONS.map(
        action => `"${action}"`,
      ).join(', ')}, but is ${JSON.stringify(value) ?? 'missing'}`,
    );
  }
  return value as ProxmoxPowerAction;
}

/**
 * Starts, shuts down, reboots and stops virtual machines and containers. The
 * only service of the HTTP API that changes anything in Proxmox.
 */
export class ProxmoxPowerService {
  constructor(
    private readonly options: {
      details: ProxmoxDetailsService;
      /** Overridable so tests do not have to wait. */
      sleep?: (ms: number) => Promise<void>;
      now?: () => number;
    },
  ) {}

  /**
   * Asks Proxmox to change the power state of a guest and waits a moment for
   * the task, so that a request that fails at once is reported as failed. A
   * task that takes longer, as shutting down usually does, is left running.
   */
  async setPower(
    target: { instance?: string; vmid: number },
    action: ProxmoxPowerAction,
    options?: { fromAnnotations?: boolean },
  ): Promise<ProxmoxPowerResult> {
    const { sleep = defaultSleep, now = () => Date.now() } = this.options;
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
    if (resource.template) {
      throw new InputError(
        `${target.vmid} is a template; templates cannot be started or stopped`,
      );
    }

    const node = encodeURIComponent(resource.node);
    const taskId = await client.post<unknown>(
      `/nodes/${node}/${resource.type}/${target.vmid}/status/${action}`,
    );
    const result: ProxmoxPowerResult = {
      action,
      type: resource.type === 'lxc' ? 'container' : 'vm',
      vmid: target.vmid,
      ...(resource.name ? { name: resource.name } : {}),
      node: resource.node,
      taskId: typeof taskId === 'string' ? taskId : '',
      finished: false,
    };
    if (!result.taskId) {
      // Nothing to wait for: Proxmox did it right away.
      return { ...result, finished: true };
    }

    const deadline = now() + WAIT_MS;
    for (;;) {
      const status = await client.get<{ status?: string; exitstatus?: string }>(
        `/nodes/${node}/tasks/${encodeURIComponent(result.taskId)}/status`,
      );
      if (status?.status === 'stopped') {
        if (status.exitstatus !== 'OK') {
          throw new Error(
            `Proxmox could not ${action} ${result.name ?? target.vmid} (${
              target.vmid
            }) on connection "${connection.title}": ${
              status.exitstatus ?? 'the task failed'
            }`,
          );
        }
        return { ...result, finished: true };
      }
      if (now() >= deadline) {
        return result;
      }
      await sleep(POLL_INTERVAL_MS);
    }
  }
}
