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
  formatAge,
  formatBytes,
  formatCount,
  formatCpu,
  formatDateTime,
  formatDuration,
  formatPercent,
  formatRate,
  formatUsage,
} from './format';

const GIB = 1024 ** 3;

describe('format', () => {
  it('formats sizes in binary units', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1024)).toBe('1 KiB');
    expect(formatBytes(536870912)).toBe('512 MiB');
    expect(formatBytes(GIB)).toBe('1 GiB');
    expect(formatBytes(1.5 * GIB)).toBe('1.5 GiB');
    expect(formatBytes(1.256 * GIB)).toBe('1.26 GiB');
    expect(formatBytes(62.49 * GIB)).toBe('62.5 GiB');
    expect(formatBytes(1024 ** 4 * 2)).toBe('2 TiB');
    expect(formatBytes(1024 ** 6 * 3)).toBe('3072 PiB');
  });

  it('formats percentages, usage and CPU', () => {
    expect(formatPercent(0)).toBe('0 %');
    expect(formatPercent(0.25)).toBe('25 %');
    expect(formatPercent(0.0353)).toBe('3.5 %');
    expect(formatPercent(1)).toBe('100 %');

    expect(formatUsage({ used: 1073741824, total: 4294967296 })).toBe(
      '25 % - 1 GiB of 4 GiB',
    );
    expect(formatUsage({ used: 0, total: GIB })).toBe('0 % - 0 B of 1 GiB');
    expect(formatUsage({ used: 0, total: 0 })).toBe('0 B of 0 B');

    expect(formatCpu(0.25, 4)).toBe('25 % of 4 CPUs');
    expect(formatCpu(0, 1)).toBe('0 % of 1 CPU');
    expect(formatCpu(undefined, 2)).toBe('2 CPUs');
    expect(formatCpu(0.5, undefined)).toBe('50 %');

    expect(formatCount(1, 'node')).toBe('1 node');
    expect(formatCount(0, 'container')).toBe('0 containers');
  });

  it('formats durations as days, hours and minutes', () => {
    expect(formatDuration(0)).toBe('less than a minute');
    expect(formatDuration(59)).toBe('less than a minute');
    expect(formatDuration(60)).toBe('1m');
    expect(formatDuration(3600)).toBe('1h 0m');
    expect(formatDuration(3 * 3600 + 4 * 60 + 5)).toBe('3h 4m');
    expect(formatDuration(86400)).toBe('1d 0h 0m');
    expect(formatDuration(2 * 86400 + 3 * 3600 + 4 * 60)).toBe('2d 3h 4m');
  });

  it('marks missing values as unavailable instead of zero', () => {
    expect(formatBytes(undefined)).toBe('unavailable');
    expect(formatBytes(Number.NaN)).toBe('unavailable');
    expect(formatBytes(-1)).toBe('unavailable');
    expect(formatPercent(undefined)).toBe('unavailable');
    expect(formatUsage(undefined)).toBe('unavailable');
    expect(formatDuration(undefined)).toBe('unavailable');
    expect(formatCpu(undefined, undefined)).toBe('unavailable');
  });

  it('formats rates', () => {
    expect(formatRate(0)).toBe('0 B/s');
    expect(formatRate(1536)).toBe('1.5 KiB/s');
    expect(formatRate(5 * 1024 ** 2)).toBe('5 MiB/s');
    expect(formatRate(undefined)).toBe('unavailable');
    expect(formatRate(-1)).toBe('unavailable');
  });

  it('formats how long ago something happened', () => {
    const now = 1_800_000_000;
    expect(formatAge(now, now)).toBe('just now');
    expect(formatAge(now - 59, now)).toBe('just now');
    expect(formatAge(now - 60, now)).toBe('1 minute ago');
    expect(formatAge(now - 59 * 60, now)).toBe('59 minutes ago');
    expect(formatAge(now - 3600, now)).toBe('1 hour ago');
    // Hours up to two days, as "yesterday at about this time" is 24 hours.
    expect(formatAge(now - 47 * 3600, now)).toBe('47 hours ago');
    expect(formatAge(now - 48 * 3600, now)).toBe('2 days ago');
    expect(formatAge(now - 400 * 86400, now)).toBe('400 days ago');
    // A clock that is ahead does not make it the future.
    expect(formatAge(now + 30, now)).toBe('just now');
    expect(formatAge(undefined, now)).toBe('unavailable');
    expect(formatAge(0, now)).toBe('unavailable');

    expect(formatDateTime(undefined)).toBe('unavailable');
    expect(formatDateTime(now)).toBe(
      new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(now * 1000)),
    );
  });
});
