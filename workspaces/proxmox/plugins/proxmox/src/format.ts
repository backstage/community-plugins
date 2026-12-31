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

import { ProxmoxUsage } from '@backstage-community/plugin-proxmox-common';

/** Shown in place of a value that Proxmox does not report. */
export const UNAVAILABLE = 'unavailable';

const UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Formats a number of bytes in binary units, for example `1.5 GiB`. */
export function formatBytes(bytes: number | undefined): string {
  if (!isNumber(bytes) || bytes < 0) {
    return UNAVAILABLE;
  }
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  // At most two decimals, and none that are zero.
  return `${Number(value.toFixed(value < 10 ? 2 : 1))} ${UNITS[unit]}`;
}

/** Formats a fraction between 0 and 1 as a percentage, for example `25 %`. */
export function formatPercent(fraction: number | undefined): string {
  if (!isNumber(fraction)) {
    return UNAVAILABLE;
  }
  return `${Number((fraction * 100).toFixed(1))} %`;
}

/** Formats a usage as `25 % - 1 GiB of 4 GiB`, the percentage first. */
export function formatUsage(usage: ProxmoxUsage | undefined): string {
  if (!usage || !isNumber(usage.used) || !isNumber(usage.total)) {
    return UNAVAILABLE;
  }
  const amount = `${formatBytes(usage.used)} of ${formatBytes(usage.total)}`;
  return usage.total > 0
    ? `${formatPercent(usage.used / usage.total)} - ${amount}`
    : amount;
}

/** Formats a number of seconds as days, hours and minutes: `2d 3h 4m`. */
export function formatDuration(seconds: number | undefined): string {
  if (!isNumber(seconds) || seconds < 0) {
    return UNAVAILABLE;
  }
  if (seconds < 60) {
    return 'less than a minute';
  }
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (days || hours) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
}

/**
 * Formats how long ago a moment was: `5 minutes ago`, `3 hours ago`,
 * `12 days ago`. Both are in seconds since the epoch.
 */
export function formatAge(time: number | undefined, now: number): string {
  if (!isNumber(time) || time <= 0) {
    return UNAVAILABLE;
  }
  const seconds = Math.max(0, now - time);
  const plural = (count: number, unit: string) =>
    `${count} ${unit}${count === 1 ? '' : 's'} ago`;
  if (seconds < 60) {
    return 'just now';
  }
  if (seconds < 3600) {
    return plural(Math.floor(seconds / 60), 'minute');
  }
  if (seconds < 2 * 86400) {
    return plural(Math.floor(seconds / 3600), 'hour');
  }
  return plural(Math.floor(seconds / 86400), 'day');
}

/** Formats a moment, given in seconds since the epoch, as date and time. */
export function formatDateTime(time: number | undefined): string {
  if (!isNumber(time) || time <= 0) {
    return UNAVAILABLE;
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(time * 1000));
}

/** Formats a CPU usage of a number of CPUs: `25 % of 4 CPUs`. */
export function formatCpu(
  fraction: number | undefined,
  cpus: number | undefined,
): string {
  const count = isNumber(cpus) ? formatCount(cpus, 'CPU') : undefined;
  if (!isNumber(fraction)) {
    return count ?? UNAVAILABLE;
  }
  return count
    ? `${formatPercent(fraction)} of ${count}`
    : formatPercent(fraction);
}

/** Formats a count with its noun: `1 node`, `3 nodes`. */
export function formatCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** Formats a number of bytes per second, for example `1.5 MiB/s`. */
export function formatRate(bytesPerSecond: number | undefined): string {
  const bytes = formatBytes(bytesPerSecond);
  return bytes === UNAVAILABLE ? UNAVAILABLE : `${bytes}/s`;
}
