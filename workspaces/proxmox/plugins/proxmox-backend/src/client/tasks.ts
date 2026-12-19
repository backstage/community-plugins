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
import { ProxmoxClient } from '@backstage-community/plugin-proxmox-node';

/** The status document Proxmox returns for a task. */
export type ProxmoxTaskStatus = {
  status: 'running' | 'stopped';
  exitstatus?: string;
  type?: string;
  node?: string;
};

/** The result of a Proxmox task, as reported in action outputs. */
export type ProxmoxTaskResult = {
  taskId: string;
  exitStatus?: string;
};

const INITIAL_POLL_INTERVAL_MS = 500;
const MAX_POLL_INTERVAL_MS = 5000;
const POLL_BACKOFF_FACTOR = 1.5;

/**
 * A Proxmox task id carries the node that runs it as its second field:
 * `UPID:<node>:<pid>:<pstart>:<starttime>:<type>:<id>:<user>:`. Reading it
 * from there is what lets callers await a task with nothing but the id an
 * earlier action returned.
 */
const UPID_PATTERN = /^UPID:([^:\s]+):/;

/** Returns the node a task id belongs to, or undefined when it is not a UPID. */
export function nodeFromTaskId(taskId: string): string | undefined {
  return UPID_PATTERN.exec(taskId)?.[1];
}

const defaultSleep = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

/**
 * Waits for a Proxmox task to finish.
 *
 * Proxmox answers write requests with a task id (UPID) rather than a result,
 * so an action that returned as soon as the request was accepted would report
 * success for work that fails moments later. Polling until the task is
 * `stopped` and requiring an `OK` exit status is what makes a failed Proxmox
 * job a failed template step.
 */
export async function waitForProxmoxTask(options: {
  client: ProxmoxClient;
  node: string;
  taskId: string;
  timeoutSeconds: number;
  operation: string;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}): Promise<ProxmoxTaskResult> {
  const {
    client,
    node,
    taskId,
    timeoutSeconds,
    operation,
    sleep = defaultSleep,
    now = () => Date.now(),
  } = options;

  const deadline = now() + timeoutSeconds * 1000;
  let interval = INITIAL_POLL_INTERVAL_MS;

  for (;;) {
    const status = await client.get<ProxmoxTaskStatus>(
      `/nodes/${encodeURIComponent(node)}/tasks/${encodeURIComponent(
        taskId,
      )}/status`,
    );

    if (status?.status === 'stopped') {
      if (status.exitstatus !== 'OK') {
        throw new Error(
          `Proxmox task ${taskId} for ${operation} failed with exit status "${
            status.exitstatus ?? 'unknown'
          }"`,
        );
      }
      return { taskId, exitStatus: status.exitstatus };
    }

    if (now() >= deadline) {
      throw new Error(
        `Timed out after ${timeoutSeconds}s waiting for Proxmox task ${taskId} (${operation}); the task may still be running and can be inspected in Proxmox`,
      );
    }

    await sleep(interval);
    interval = Math.min(
      Math.round(interval * POLL_BACKOFF_FACTOR),
      MAX_POLL_INTERVAL_MS,
    );
  }
}

/**
 * Normalizes the task id a Proxmox write endpoint returned, and waits for the
 * task unless the caller opted out.
 */
export async function resolveProxmoxTask(options: {
  client: ProxmoxClient;
  node: string;
  taskId: unknown;
  waitForCompletion: boolean;
  timeoutSeconds: number;
  operation: string;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}): Promise<ProxmoxTaskResult> {
  const { taskId, waitForCompletion, ...rest } = options;

  if (typeof taskId !== 'string' || !taskId) {
    // A few endpoints complete synchronously and return no UPID.
    return { taskId: '' };
  }
  if (!waitForCompletion) {
    return { taskId };
  }
  return waitForProxmoxTask({ ...rest, taskId });
}
