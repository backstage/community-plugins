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
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { runningVm } from '../__fixtures__/details';
import { guestHistory, HISTORY_START } from '../__fixtures__/usage';
import { useUsageSection } from './useUsage';

const GIB = 1024 ** 3;

/** A week in which the machine was nearly idle. */
const weekHistory: ProxmoxUsageHistory = {
  type: 'vm',
  timeframe: 'week',
  points: Array.from({ length: 5 }, (_, index) => ({
    time: HISTORY_START - (4 - index) * 3 * 3600,
    cpu: 0.02,
    cpus: 4,
    memoryUsed: GIB,
    memoryTotal: 4 * GIB,
  })),
};

const fetchHistory = jest.fn();

/** The section of a guest, with a way to read its details again. */
function Usage(props: { details?: ProxmoxEntityDetails }) {
  const [details, setDetails] = useState(props.details);
  return (
    <>
      <button onClick={() => setDetails({ ...runningVm, cpu: 0.99 })}>
        Read again
      </button>
      {useUsageSection('vm/100', details, fetchHistory, 'proxmox.entity.read')}
    </>
  );
}

const cpu = () =>
  within(
    screen
      .getByRole('heading', { name: 'CPU' })
      .closest('.bui-Card') as HTMLElement,
  );

describe('useUsageSection', () => {
  beforeEach(() => {
    fetchHistory.mockReset();
  });

  it('opens with the hour, and reads the timeframe that is chosen', async () => {
    let answerWeek: (history: ProxmoxUsageHistory) => void = () => {};
    fetchHistory.mockImplementation((timeframe: ProxmoxUsageTimeframe) =>
      timeframe === 'week'
        ? new Promise<ProxmoxUsageHistory>(resolve => {
            answerWeek = resolve;
          })
        : Promise.resolve(guestHistory),
    );
    await renderInTestApp(<Usage details={runningVm} />);

    // The last hour, as before.
    expect(await cpu().findByText('55 % of 4 CPUs')).toBeInTheDocument();
    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(fetchHistory).toHaveBeenCalledWith('hour');

    // A week: asked for, and until it is there the hour is not passed off
    // as it.
    await userEvent.click(screen.getByRole('radio', { name: 'Week' }));
    expect(fetchHistory).toHaveBeenLastCalledWith('week');
    expect(
      await screen.findAllByRole('progressbar', { name: /Loading .* usage/ }),
    ).toHaveLength(5);
    expect(screen.queryByText('55 % of 4 CPUs')).not.toBeInTheDocument();

    answerWeek(weekHistory);
    expect(await cpu().findByText('2 % of 4 CPUs')).toBeInTheDocument();
    // What the week does not say is named by the week: network and disk I/O.
    expect(
      screen.getAllByText('Proxmox has recorded no data for the last week.'),
    ).toHaveLength(2);

    // A new reading of the details does not add a point to the week.
    await userEvent.click(screen.getByRole('button', { name: 'Read again' }));
    expect(cpu().getByText('2 % of 4 CPUs')).toBeInTheDocument();

    // Back to the hour, which is read again.
    await userEvent.click(screen.getByRole('radio', { name: 'Hour' }));
    expect(fetchHistory).toHaveBeenLastCalledWith('hour');
    expect(fetchHistory).toHaveBeenCalledTimes(3);
    expect(
      await screen.findByRole('radio', { name: 'Hour', checked: true }),
    ).toBeInTheDocument();
    expect(cpu().queryByText('2 % of 4 CPUs')).not.toBeInTheDocument();
  });

  it('renders nothing before the details are there', async () => {
    fetchHistory.mockResolvedValue(guestHistory);
    await renderInTestApp(<Usage />);
    expect(
      screen.queryByRole('region', { name: 'Usage' }),
    ).not.toBeInTheDocument();
    expect(fetchHistory).toHaveBeenCalledWith('hour');
  });
});
