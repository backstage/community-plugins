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
  AuthService,
  DiscoveryService,
  LoggerService,
  SchedulerServiceTaskScheduleDefinition,
} from '@backstage/backend-plugin-api';
import { HumanDuration } from '@backstage/types';
import {
  LinguistAdminConfig,
  LinguistAdminTask,
} from '@backstage-community/plugin-linguist-common';
import { kindOrDefault } from '../api/LinguistBackendClient';

export const TASK_ID = 'linguist_process_entities';
export const REDACTED_ERROR = 'Last run failed, see backend logs';
const DEFAULT_BATCH_SIZE = 20;

// Keys of the linguist-js `Options` interface (node_modules/linguist-js/dist/types.d.ts).
// Anything else in config is dropped so secrets cannot leak through this DTO.
const ALLOWED_LINGUIST_JS_OPTIONS = [
  'fileContent',
  'ignoredFiles',
  'ignoredLanguages',
  'categories',
  'keepVendored',
  'keepBinary',
  'relativePaths',
  'childLanguages',
  'quick',
  'offline',
  'checkIgnored',
  'checkAttributes',
  'checkHeuristics',
  'checkShebang',
  'checkModeline',
] as const;

export function buildAdminConfig(input: {
  schedule?: SchedulerServiceTaskScheduleDefinition;
  batchSize?: number;
  useSourceLocation: boolean;
  age?: HumanDuration;
  kind?: string[];
  linguistJsOptions?: Record<string, unknown>;
}): LinguistAdminConfig {
  let linguistJsOptions: Record<string, unknown> | null = null;
  if (input.linguistJsOptions) {
    linguistJsOptions = {};
    for (const key of ALLOWED_LINGUIST_JS_OPTIONS) {
      if (key in input.linguistJsOptions) {
        linguistJsOptions[key] = input.linguistJsOptions[key];
      }
    }
  }
  return {
    schedule: input.schedule
      ? {
          frequency: input.schedule.frequency,
          timeout: input.schedule.timeout,
          initialDelay: input.schedule.initialDelay ?? null,
          scope: input.schedule.scope ?? null,
        }
      : null,
    batchSize: input.batchSize ?? DEFAULT_BATCH_SIZE,
    useSourceLocation: input.useSourceLocation,
    age: input.age ? ({ ...input.age } as Record<string, number>) : null,
    kind: kindOrDefault(input.kind),
    linguistJsOptions,
  };
}

type SchedulerTaskApiItem = {
  taskId: string;
  taskState:
    | {
        status: 'idle';
        startsAt?: string;
        lastRunEndedAt?: string;
        lastRunError?: string;
      }
    | {
        status: 'running';
        startedAt: string;
        lastRunEndedAt?: string;
        lastRunError?: string;
      }
    | null;
};

export async function readTaskStatus(deps: {
  discovery: DiscoveryService;
  auth: AuthService;
  logger: LoggerService;
  scheduled: boolean;
  fetchFn?: typeof fetch;
}): Promise<LinguistAdminTask> {
  const task: LinguistAdminTask = {
    id: TASK_ID,
    scheduled: deps.scheduled,
    status: null,
    lastRunStartedAt: null,
    lastRunEndedAt: null,
    lastRunError: null,
    nextRunAt: null,
  };
  if (!deps.scheduled) return task;

  try {
    const baseUrl = await deps.discovery.getBaseUrl('linguist');
    const { token } = await deps.auth.getPluginRequestToken({
      onBehalfOf: await deps.auth.getOwnServiceCredentials(),
      targetPluginId: 'linguist',
    });
    const response = await (deps.fetchFn ?? fetch)(
      `${baseUrl}/.backstage/scheduler/v1/tasks`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!response.ok) return task;
    const body = (await response.json()) as {
      tasks?: SchedulerTaskApiItem[];
    };
    const state = Array.isArray(body?.tasks)
      ? body.tasks.find(i => i.taskId === TASK_ID)?.taskState
      : undefined;
    if (!state) return task;

    task.status = state.status;
    task.lastRunEndedAt = state.lastRunEndedAt ?? null;
    task.lastRunError = state.lastRunError ? REDACTED_ERROR : null;
    if (state.status === 'idle') {
      task.nextRunAt = state.startsAt ?? null;
    } else {
      task.lastRunStartedAt = state.startedAt;
    }
  } catch (error) {
    deps.logger.warn(`Unable to read Linguist task status: ${error}`);
  }
  return task;
}
