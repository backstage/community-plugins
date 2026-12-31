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
  ProxmoxEntityDetails,
  ProxmoxUsageHistory,
  ProxmoxUsagePoint,
} from '@backstage-community/plugin-proxmox-common';

/** How much of the past the graphs show, in seconds. */
export const WINDOW_SECONDS = 3600;

/** Readings further apart than this are not turned into a rate. */
const MAX_RATE_GAP_SECONDS = 60;

/** The traffic counters of a guest at the time of a reading. */
type Counters = {
  time: number;
  netIn?: number;
  netOut?: number;
  diskRead?: number;
  diskWrite?: number;
};

/**
 * The points of the graphs of one object: the history Proxmox recorded,
 * continued by what the live readings add.
 */
export type UsageSeries = {
  points: ProxmoxUsagePoint[];
  /** The counters of the last reading, to derive rates from the next. */
  counters?: Counters;
};

export const EMPTY_SERIES: UsageSeries = { points: [] };

function trim(points: ProxmoxUsagePoint[]): ProxmoxUsagePoint[] {
  const newest = points[points.length - 1]?.time;
  return newest === undefined
    ? points
    : points.filter(point => point.time > newest - WINDOW_SECONDS);
}

/**
 * Puts a freshly read history under the series. The history is the truth for
 * the time it covers, so it replaces everything up to its newest point; live
 * points after that stay, and the line does not jump.
 */
export function mergeHistory(
  series: UsageSeries,
  history: Pick<ProxmoxUsageHistory, 'points'>,
): UsageSeries {
  const newest = history.points[history.points.length - 1]?.time;
  if (newest === undefined) {
    return series;
  }
  return {
    ...series,
    points: trim([
      ...history.points,
      ...series.points.filter(point => point.time > newest),
    ]),
  };
}

const COUNTER_FIELDS = ['netIn', 'netOut', 'diskRead', 'diskWrite'] as const;

/**
 * Adds a point from a live reading of the details. A guest reports its
 * traffic as counters, so its rates are the difference to the reading
 * before. What a reading does not say (the network of a node, anything of an
 * instance or of a group of guests) is left to the history.
 */
export function appendLiveSample(
  series: UsageSeries,
  details: ProxmoxEntityDetails,
  nowMs: number,
): UsageSeries {
  const time = Math.floor(nowMs / 1000);
  const last = series.points[series.points.length - 1];
  if (
    details.type === 'instance' ||
    details.type === 'guests' ||
    (last && last.time >= time)
  ) {
    return series;
  }

  const point: ProxmoxUsagePoint = { time };
  let counters: Counters | undefined;

  if (details.type === 'node') {
    if (details.status === 'offline') {
      return series;
    }
    point.cpu = details.cpu;
    point.cpus = details.cpus;
    point.memoryUsed = details.memory?.used;
    point.memoryTotal = details.memory?.total;
    point.swapUsed = details.swap?.used;
    point.swapTotal = details.swap?.total;
    point.diskUsed = details.rootFs?.used;
    point.diskTotal = details.rootFs?.total;
    point.loadAverage = details.loadAverage?.[0];
  } else {
    if (details.status !== 'running') {
      // Nothing is used, and the counters start over with the next start.
      return { ...series, counters: undefined };
    }
    point.cpu = details.cpu;
    point.cpus = details.cpus;
    point.memoryUsed = details.memory?.used;
    point.memoryTotal = details.memory?.total;
    if (details.disk?.used) {
      point.diskUsed = details.disk.used;
      point.diskTotal = details.disk.total;
    }

    counters = {
      time,
      netIn: details.netIn,
      netOut: details.netOut,
      diskRead: details.diskRead,
      diskWrite: details.diskWrite,
    };
    const previous = series.counters;
    const seconds = previous ? time - previous.time : 0;
    if (previous && seconds > 0 && seconds <= MAX_RATE_GAP_SECONDS) {
      for (const field of COUNTER_FIELDS) {
        const before = previous[field];
        const now = counters[field];
        // A counter that went down was reset by a restart of the guest.
        if (before !== undefined && now !== undefined && now >= before) {
          point[field] = (now - before) / seconds;
        }
      }
    }
  }

  const cleaned = Object.fromEntries(
    Object.entries(point).filter(
      ([, value]) => typeof value === 'number' && Number.isFinite(value),
    ),
  ) as ProxmoxUsagePoint;
  if (Object.keys(cleaned).length <= 1) {
    return { ...series, counters };
  }
  return { points: trim([...series.points, cleaned]), counters };
}
