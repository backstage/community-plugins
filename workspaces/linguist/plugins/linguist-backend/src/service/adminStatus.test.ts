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

import { mockServices } from '@backstage/backend-test-utils';
import {
  buildAdminConfig,
  readTaskStatus,
  REDACTED_ERROR,
  TASK_ID,
} from './adminStatus';

describe('buildAdminConfig', () => {
  it('applies defaults and allowlists linguist-js options', () => {
    expect(buildAdminConfig({ useSourceLocation: false })).toEqual({
      schedule: null,
      batchSize: 20,
      useSourceLocation: false,
      age: null,
      kind: ['API', 'Component', 'Template'],
      linguistJsOptions: null,
    });

    const config = buildAdminConfig({
      schedule: {
        frequency: { minutes: 5 },
        timeout: { minutes: 2 },
        initialDelay: { seconds: 15 },
      },
      batchSize: 5,
      useSourceLocation: true,
      age: { days: 30 },
      kind: ['Component'],
      linguistJsOptions: {
        ignoredLanguages: ['Markdown'],
        secretToken: 'abc', // not a linguist-js option: must be dropped
      },
    });
    expect(config.schedule).toEqual({
      frequency: { minutes: 5 },
      timeout: { minutes: 2 },
      initialDelay: { seconds: 15 },
      scope: null,
    });
    expect(config.linguistJsOptions).toEqual({
      ignoredLanguages: ['Markdown'],
    });
    expect(JSON.stringify(config)).not.toContain('abc');
  });
});

describe('readTaskStatus', () => {
  const discovery = mockServices.discovery.mock({
    getBaseUrl: async () => 'http://localhost:7007/api/linguist',
  });
  const auth = mockServices.auth();
  const logger = mockServices.logger.mock();

  // Mirrors the scheduler endpoint's real response: { tasks: [...] }
  const respond = (tasks: unknown[], ok = true) =>
    jest.fn(async () => ({ ok, json: async () => ({ tasks }) } as Response));

  it('maps idle state, uses startsAt as next run and redacts errors', async () => {
    const fetchFn = respond([
      {
        taskId: TASK_ID,
        taskState: {
          status: 'idle',
          startsAt: '2026-12-24T10:00:00.000Z',
          lastRunEndedAt: '2026-12-24T09:55:00.000Z',
          lastRunError:
            '{"message":"https://user:token@git.example.com failed"}',
        },
      },
    ]);
    const task = await readTaskStatus({
      discovery,
      auth,
      logger,
      scheduled: true,
      fetchFn,
    });
    expect(fetchFn).toHaveBeenCalledWith(
      'http://localhost:7007/api/linguist/.backstage/scheduler/v1/tasks',
      expect.objectContaining({
        headers: { Authorization: expect.stringMatching(/^Bearer /) },
      }),
    );
    expect(task).toEqual({
      id: TASK_ID,
      scheduled: true,
      status: 'idle',
      lastRunStartedAt: null,
      lastRunEndedAt: '2026-12-24T09:55:00.000Z',
      lastRunError: REDACTED_ERROR,
      nextRunAt: '2026-12-24T10:00:00.000Z',
    });
    expect(JSON.stringify(task)).not.toContain('token');
  });

  it('maps running state', async () => {
    const task = await readTaskStatus({
      discovery,
      auth,
      logger,
      scheduled: true,
      fetchFn: respond([
        {
          taskId: TASK_ID,
          taskState: { status: 'running', startedAt: '2026-12-24T10:00:00Z' },
        },
      ]),
    });
    expect(task.status).toBe('running');
    expect(task.lastRunStartedAt).toBe('2026-12-24T10:00:00Z');
    expect(task.nextRunAt).toBeNull();
  });

  it('returns nulls when unscheduled, unlisted or unreachable', async () => {
    const empty = {
      id: TASK_ID,
      status: null,
      lastRunStartedAt: null,
      lastRunEndedAt: null,
      lastRunError: null,
      nextRunAt: null,
    };
    const unscheduledFetch = respond([]);
    expect(
      await readTaskStatus({
        discovery,
        auth,
        logger,
        scheduled: false,
        fetchFn: unscheduledFetch,
      }),
    ).toEqual({ ...empty, scheduled: false });
    expect(unscheduledFetch).not.toHaveBeenCalled();

    expect(
      await readTaskStatus({
        discovery,
        auth,
        logger,
        scheduled: true,
        fetchFn: respond([{ taskId: 'other', taskState: null }]),
      }),
    ).toEqual({ ...empty, scheduled: true });

    expect(
      await readTaskStatus({
        discovery,
        auth,
        logger,
        scheduled: true,
        fetchFn: jest.fn(async () => {
          throw new Error('ECONNREFUSED');
        }),
      }),
    ).toEqual({ ...empty, scheduled: true });

    expect(
      await readTaskStatus({
        discovery,
        auth,
        logger,
        scheduled: true,
        fetchFn: respond([], false),
      }),
    ).toEqual({ ...empty, scheduled: true });
  });
});
