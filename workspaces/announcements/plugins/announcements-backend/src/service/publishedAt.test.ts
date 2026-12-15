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
import { DateTime } from 'luxon';
import { getPublishedAt } from './publishedAt';

describe('getPublishedAt', () => {
  const now = DateTime.fromISO('2025-06-15T12:00:00.000Z');
  const yesterday = now.minus({ days: 1 });
  const lastWeek = now.minus({ weeks: 1 });
  const tomorrow = now.plus({ days: 1 });
  const nextWeek = now.plus({ weeks: 1 });

  beforeEach(() => {
    jest.useFakeTimers({ now: now.toJSDate() });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    ['created active', true, yesterday, undefined, now],
    ['created active with a later start', true, tomorrow, undefined, tomorrow],
    ['created inactive', false, yesterday, undefined, null],
    ['created inactive with a later start', false, tomorrow, undefined, null],
    ['draft edited', false, yesterday, null, null],
    ['draft activated', true, yesterday, null, now],
    ['draft activated with a later start', true, tomorrow, null, tomorrow],
    ['rescheduled to a later start', true, nextWeek, tomorrow, nextWeek],
    ['rescheduled to an earlier start', true, tomorrow, nextWeek, tomorrow],
    ['rescheduled to start immediately', true, yesterday, tomorrow, now],
    ['rescheduled after it started', true, tomorrow, lastWeek, tomorrow],
    [
      'published, then edited or reactivated',
      true,
      lastWeek,
      lastWeek,
      lastWeek,
    ],
    ['start moved after publishing', true, yesterday, lastWeek, lastWeek],
    ['published, then deactivated', false, lastWeek, lastWeek, lastWeek],
    ['deactivated before it started', false, tomorrow, tomorrow, null],
    [
      'published, then deactivated with a later start',
      false,
      tomorrow,
      lastWeek,
      null,
    ],
    ['deactivated with an earlier start', false, yesterday, tomorrow, null],
  ])('%s', (_, active, start_at, published_at, expected) => {
    expect(getPublishedAt({ active, start_at, published_at })?.toISO()).toBe(
      expected?.toISO(),
    );
  });
});
