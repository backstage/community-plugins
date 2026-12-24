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

import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';
import {
  cluster,
  shopGroup,
  offlineNode,
  onlineNode,
  runningVm,
  stoppedContainer,
} from '../__fixtures__/details';
import { guestHistory, HISTORY_START } from '../__fixtures__/usage';
import {
  appendLiveSample,
  EMPTY_SERIES,
  mergeHistory,
  UsageSeries,
  WINDOW_SECONDS,
} from './usageSeries';

const GIB = 1024 ** 3;
const T0 = HISTORY_START + 1000;
const at = (seconds: number) => (T0 + seconds) * 1000;

const vm = (values: Partial<typeof runningVm>): ProxmoxEntityDetails => ({
  ...runningVm,
  ...values,
});

describe('appendLiveSample', () => {
  it('adds a point per reading and derives rates from the counters of a guest', () => {
    let series = appendLiveSample(
      EMPTY_SERIES,
      vm({ netIn: 1_000_000, netOut: 0, diskRead: 0, diskWrite: 4096 }),
      at(0),
    );
    // The first reading has nothing to compare its counters with.
    expect(series.points).toEqual([
      {
        time: T0,
        cpu: 0.125,
        cpus: 4,
        memoryUsed: GIB,
        memoryTotal: 4 * GIB,
      },
    ]);

    series = appendLiveSample(
      series,
      vm({ netIn: 1_500_000, netOut: 500, diskRead: 0, diskWrite: 9096 }),
      at(5) + 400,
    );
    expect(series.points).toHaveLength(2);
    expect(series.points[1]).toMatchObject({
      time: T0 + 5,
      netIn: 100_000,
      netOut: 100,
      diskRead: 0,
      diskWrite: 1000,
    });

    // A second reading in the same second adds nothing.
    expect(appendLiveSample(series, vm({}), at(5) + 900)).toBe(series);
  });

  it('adds no rate after a counter reset or a long gap', () => {
    const first = appendLiveSample(
      EMPTY_SERIES,
      vm({ netIn: 5000, netOut: 5000 }),
      at(0),
    );

    // Restarted: the incoming counter started over, the other did not.
    const reset = appendLiveSample(
      first,
      vm({ netIn: 100, netOut: 6000 }),
      at(5),
    );
    expect(reset.points[1].netIn).toBeUndefined();
    expect(reset.points[1].netOut).toBe(200);

    // The page was hidden for ten minutes; an average over that is no rate.
    const late = appendLiveSample(
      first,
      vm({ netIn: 9000, netOut: 9000 }),
      at(600),
    );
    expect(late.points[1]).toMatchObject({ time: T0 + 600, cpu: 0.125 });
    expect(late.points[1].netIn).toBeUndefined();
    // The next reading has a neighbour again.
    expect(
      appendLiveSample(late, vm({ netIn: 9500, netOut: 9000 }), at(605))
        .points[2],
    ).toMatchObject({ netIn: 100, netOut: 0 });
  });

  it('reads what a node says, and nothing from stopped, offline and aggregate objects', () => {
    expect(appendLiveSample(EMPTY_SERIES, onlineNode, at(0)).points).toEqual([
      {
        time: T0,
        cpu: onlineNode.cpu,
        cpus: onlineNode.cpus,
        memoryUsed: onlineNode.memory!.used,
        memoryTotal: onlineNode.memory!.total,
        swapUsed: onlineNode.swap!.used,
        swapTotal: onlineNode.swap!.total,
        diskUsed: onlineNode.rootFs!.used,
        diskTotal: onlineNode.rootFs!.total,
        loadAverage: onlineNode.loadAverage![0],
      },
    ]);

    expect(appendLiveSample(EMPTY_SERIES, offlineNode, at(0)).points).toEqual(
      [],
    );
    expect(appendLiveSample(EMPTY_SERIES, cluster, at(0)).points).toEqual([]);
    expect(appendLiveSample(EMPTY_SERIES, shopGroup, at(0)).points).toEqual([]);

    // A stopped guest adds nothing and forgets the counters.
    const running = appendLiveSample(EMPTY_SERIES, vm({ netIn: 1 }), at(0));
    const stopped = appendLiveSample(running, stoppedContainer, at(5));
    expect(stopped.points).toHaveLength(1);
    expect(stopped.counters).toBeUndefined();
  });

  it('keeps one hour', () => {
    let series: UsageSeries = EMPTY_SERIES;
    series = appendLiveSample(series, vm({}), at(0));
    series = appendLiveSample(series, vm({}), at(WINDOW_SECONDS - 1));
    expect(series.points).toHaveLength(2);
    series = appendLiveSample(series, vm({}), at(WINDOW_SECONDS + 10));
    expect(series.points.map(point => point.time)).toEqual([
      T0 + WINDOW_SECONDS - 1,
      T0 + WINDOW_SECONDS + 10,
    ]);
  });
});

describe('mergeHistory', () => {
  it('replaces what the history covers and keeps newer live points', () => {
    const newest = guestHistory.points[guestHistory.points.length - 1].time;
    const live: UsageSeries = {
      points: [
        { time: newest - 30, cpu: 0.9 },
        { time: newest + 5, cpu: 0.8 },
        { time: newest + 10, cpu: 0.7 },
      ],
      counters: { time: newest + 10, netIn: 1 },
    };

    const merged = mergeHistory(live, guestHistory);
    expect(merged.points.map(point => point.time)).toEqual([
      ...guestHistory.points.map(point => point.time),
      newest + 5,
      newest + 10,
    ]);
    expect(merged.counters).toBe(live.counters);

    // An empty history changes nothing; an old one is cut to the window.
    expect(mergeHistory(live, { points: [] })).toBe(live);
    expect(
      mergeHistory(
        { points: [{ time: newest + WINDOW_SECONDS, cpu: 1 }] },
        guestHistory,
      ).points.map(point => point.time),
    ).toEqual([newest + WINDOW_SECONDS]);
  });
});
