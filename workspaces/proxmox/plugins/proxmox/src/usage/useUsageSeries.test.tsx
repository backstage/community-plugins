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

import { act, renderHook } from '@testing-library/react';
import {
  ProxmoxEntityDetails,
  ProxmoxUsageHistory,
} from '@backstage-community/plugin-proxmox-common';
import { runningVm } from '../__fixtures__/details';
import { guestHistory } from '../__fixtures__/usage';
import { useUsageSeries } from './useUsageSeries';

type Props = {
  id: string;
  details?: ProxmoxEntityDetails;
  history?: ProxmoxUsageHistory;
};

describe('useUsageSeries', () => {
  const newest = guestHistory.points[guestHistory.points.length - 1].time;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime((newest + 20) * 1000);
  });
  afterEach(() => jest.useRealTimers());

  it('continues the history with every reading, and starts over for another object', () => {
    const { result, rerender } = renderHook(
      (props: Props) => useUsageSeries(props.id, props.details, props.history),
      { initialProps: { id: 'a' } as Props },
    );
    expect(result.current).toEqual([]);

    // The first reading arrives before the history.
    rerender({ id: 'a', details: { ...runningVm, netIn: 1000 } });
    expect(result.current.map(point => point.time)).toEqual([newest + 20]);

    rerender({
      id: 'a',
      details: { ...runningVm, netIn: 1000 },
      history: guestHistory,
    });
    expect(result.current).toHaveLength(guestHistory.points.length + 1);
    expect(result.current[0]).toBe(guestHistory.points[0]);

    // Five seconds later the next reading adds a point with a rate.
    act(() => jest.advanceTimersByTime(5000));
    rerender({
      id: 'a',
      details: { ...runningVm, netIn: 6000 },
      history: guestHistory,
    });
    expect(result.current).toHaveLength(guestHistory.points.length + 2);
    expect(result.current[result.current.length - 1]).toMatchObject({
      time: newest + 25,
      cpu: 0.125,
      netIn: 1000,
    });

    // The same details again (a re-render) add nothing.
    const before = result.current;
    rerender({
      id: 'a',
      details: { ...runningVm, netIn: 6000 },
      history: guestHistory,
    });
    expect(result.current).toHaveLength(before.length);

    // Another object must not inherit the points.
    rerender({ id: 'b' });
    expect(result.current).toEqual([]);
  });
});
