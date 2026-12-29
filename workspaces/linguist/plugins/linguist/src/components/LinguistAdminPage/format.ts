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

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
  ['second', 1000],
];

const toDate = (iso: string | null | undefined): Date | undefined => {
  if (!iso) return undefined;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

/** "Dec 24, 2026, 10:00 AM", or an em dash when missing. */
export const formatDateTime = (iso: string | null | undefined): string => {
  const date = toDate(iso);
  return date ? dateTime.format(date) : '—';
};

/** "in 2 minutes" / "5 minutes ago", or undefined when missing. */
export const formatRelative = (
  iso: string | null | undefined,
): string | undefined => {
  const date = toDate(iso);
  if (!date) return undefined;
  const diff = date.getTime() - Date.now();
  const [unit, ms] =
    UNITS.find(([, size]) => Math.abs(diff) >= size) ?? UNITS[UNITS.length - 1];
  return relative.format(Math.round(diff / ms), unit);
};

const DURATION_UNITS: Array<[string, string]> = [
  ['years', 'year'],
  ['months', 'month'],
  ['weeks', 'week'],
  ['days', 'day'],
  ['hours', 'hour'],
  ['minutes', 'minute'],
  ['seconds', 'second'],
  ['milliseconds', 'millisecond'],
];

const ISO_DURATION =
  /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;

const joinParts = (parts: Array<[number, string]>) =>
  parts
    .filter(([n]) => n > 0)
    .map(([n, unit]) => `${n} ${unit}${n === 1 ? '' : 's'}`)
    .join(', ');

/**
 * Formats a Backstage schedule duration for people: a HumanDuration object
 * (`{ minutes: 2 }`), an ISO 8601 string (`PT2M`) or a cron schedule.
 */
export const formatDuration = (value: unknown): string | undefined => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'string') {
    const match = ISO_DURATION.exec(value);
    if (!match) return value;
    const [, y, mo, w, d, h, mi, s] = match.map(Number);
    return (
      joinParts([
        [y, 'year'],
        [mo, 'month'],
        [w, 'week'],
        [d, 'day'],
        [h, 'hour'],
        [mi, 'minute'],
        [s, 'second'],
      ]) || '0 seconds'
    );
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.cron === 'string') return `Cron schedule ${record.cron}`;
    return (
      joinParts(
        DURATION_UNITS.map(([key, unit]) => [Number(record[key] ?? 0), unit]),
      ) || undefined
    );
  }
  return String(value);
};

/** `ignoredLanguages` becomes "Ignored languages". */
export const humanizeKey = (key: string): string => {
  const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Renders a configuration value as plain text, never as JSON. */
export const formatOptionValue = (value: unknown): string => {
  if (value === null || value === undefined) return 'Not set';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) {
    return value.length ? value.map(formatOptionValue).join(', ') : 'None';
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.length
      ? entries
          .map(([k, v]) => `${humanizeKey(k)}: ${formatOptionValue(v)}`)
          .join('; ')
      : 'None';
  }
  return String(value);
};

export const percent = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 100) : 0;
