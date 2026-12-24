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

import { renderInTestApp } from '@backstage/frontend-test-utils';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  cluster,
  onlineNode,
  runningVm,
  stoppedContainer,
} from '../__fixtures__/details';
import {
  guestHistory,
  instanceHistory,
  nodeHistory,
  HISTORY_START,
  stoppedHistory,
} from '../__fixtures__/usage';
import { PolledValue } from '../hooks/usePolledValue';
import { Sparkline } from './Sparkline';
import {
  binaryTicks,
  formatAxisTime,
  formatClock,
  formatPointTime,
} from './UsageChart';
import { latestOf, usageCardsFor } from './usageCards';
import { UsageSection } from './UsageSection';
import { ProxmoxUsageHistory } from '@backstage-community/plugin-proxmox-common';

const refresh = jest.fn();
const loaded = (
  value: ProxmoxUsageHistory,
): PolledValue<ProxmoxUsageHistory> => ({ value, loading: false, refresh });

/** The card with the given title. */
function card(title: string): HTMLElement {
  return screen
    .getByRole('heading', { name: title })
    .closest('.bui-Card') as HTMLElement;
}

const titles = () =>
  within(screen.getByRole('region', { name: 'Usage' }))
    .getAllByRole('heading')
    .map(heading => heading.textContent);

describe('UsageSection', () => {
  it('shows the graph cards of a running virtual machine with their current values', async () => {
    await renderInTestApp(
      <UsageSection
        details={runningVm}
        points={guestHistory.points}
        history={loaded(guestHistory)}
      />,
    );

    expect(titles()).toEqual([
      'CPU',
      'Memory',
      'Network',
      'Disk I/O',
      'Disk usage',
    ]);
    // The newest point: 55 % CPU, 1.9 GiB, 10 kB/s in.
    expect(within(card('CPU')).getByText('55 % of 4 CPUs')).toBeInTheDocument();
    expect(
      within(card('Memory')).getByText('47.5 % - 1.9 GiB of 4 GiB'),
    ).toBeInTheDocument();
    expect(
      within(card('Network')).getByText('In 9.77 KiB/s, out 4.88 KiB/s'),
    ).toBeInTheDocument();
    expect(
      within(card('Disk I/O')).getByText('Read 4 KiB/s, write 8 KiB/s'),
    ).toBeInTheDocument();
    // Proxmox has no disk usage for a virtual machine.
    expect(
      within(card('Disk usage')).getByText(
        'Proxmox does not report the disk usage of this virtual machine.',
      ),
    ).toBeInTheDocument();
  });

  it('explains missing data of a stopped guest and shows a placeholder while loading', async () => {
    const { rerender } = await renderInTestApp(
      <UsageSection
        details={stoppedContainer}
        points={[]}
        history={{ loading: true, refresh }}
      />,
    );
    expect(
      screen.getAllByRole('progressbar', { name: /Loading .* usage/ }),
    ).toHaveLength(5);

    rerender(
      <UsageSection
        details={stoppedContainer}
        points={stoppedHistory.points}
        history={loaded(stoppedHistory)}
      />,
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(
      screen.getAllByText(
        'There is no usage data while the container is stopped.',
      ),
    ).toHaveLength(5);
  });

  it('shows the cards of a node and of an instance', async () => {
    const { rerender } = await renderInTestApp(
      <UsageSection
        details={onlineNode}
        points={nodeHistory.points}
        history={loaded(nodeHistory)}
      />,
    );
    expect(titles()).toEqual([
      'CPU',
      'Load',
      'Memory',
      'Network',
      'Root filesystem',
    ]);
    expect(within(card('Load')).getByText('1.25')).toBeInTheDocument();
    expect(
      within(card('Root filesystem')).getByText('10 % - 10 GiB of 100 GiB'),
    ).toBeInTheDocument();

    rerender(
      <UsageSection
        details={cluster}
        points={instanceHistory.points}
        history={loaded(instanceHistory)}
      />,
    );
    expect(titles()).toEqual(['CPU', 'Memory', 'Network', 'Root filesystem']);
    expect(
      screen.getByText('The graphs do not include all nodes'),
    ).toBeInTheDocument();
    expect(screen.getByText(/pve2/)).toBeInTheDocument();

    // No history at all for a node that is fine.
    rerender(
      <UsageSection
        details={onlineNode}
        points={[]}
        history={loaded({ ...nodeHistory, points: [] })}
      />,
    );
    expect(
      screen.getAllByText('Proxmox has recorded no data for the last hour.'),
    ).toHaveLength(5);
  });

  it('explains a history that could not be read and offers a retry', async () => {
    await renderInTestApp(
      <UsageSection
        details={runningVm}
        points={[]}
        history={{
          error: new Error('Proxmox connection "Homelab" could not be reached'),
          loading: false,
          refresh,
        }}
      />,
    );

    expect(
      screen.getByText('The usage history could not be loaded'),
    ).toBeInTheDocument();
    expect(screen.getByText(/could not be reached/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'CPU' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('usage cards', () => {
  it('keeps the last known rate when the newest point lacks one, and uses round byte ticks', () => {
    const network = usageCardsFor('vm').find(
      candidate => candidate.title === 'Network',
    )!;
    const points = [
      { time: 1, netIn: 1024, netOut: 2048 },
      { time: 6, netOut: 4096 },
    ];
    expect(network.current(latestOf(network, points)!)).toBe(
      'In 1 KiB/s, out 4 KiB/s',
    );
    expect(latestOf(network, [])).toBeUndefined();

    const GIB = 1024 ** 3;
    expect(binaryTicks(2 * GIB)).toEqual([0, 0.5, 1, 1.5, 2].map(n => n * GIB));
    expect(binaryTicks(360 * 1024)).toEqual(
      [0, 100, 200, 300, 400].map(n => n * 1024),
    );
    expect(binaryTicks(64 * GIB)).toEqual(
      [0, 20, 40, 60, 80].map(n => n * GIB),
    );
    expect(binaryTicks(0)).toEqual([0, 1]);
  });
});

describe('Sparkline', () => {
  it('is named, and is left out without data', async () => {
    const { rerender } = await renderInTestApp(
      <Sparkline
        points={guestHistory.points}
        field="cpu"
        label="CPU usage over the last hour"
      />,
    );
    expect(
      screen.getByRole('img', { name: 'CPU usage over the last hour' }),
    ).toBeInTheDocument();

    rerender(
      <Sparkline
        points={stoppedHistory.points}
        field="cpu"
        label="CPU usage over the last hour"
      />,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('UsageSection timeframes', () => {
  it('offers the timeframes and names the one without data', async () => {
    const onTimeframeChange = jest.fn();
    const weekOfNothing: ProxmoxUsageHistory = {
      type: 'vm',
      timeframe: 'week',
      points: [],
    };
    const { rerender } = await renderInTestApp(
      <UsageSection
        details={runningVm}
        points={guestHistory.points}
        history={loaded(guestHistory)}
        onTimeframeChange={onTimeframeChange}
      />,
    );

    // The hour, with which the section opens, is the one that is chosen.
    const group = within(screen.getByRole('radiogroup', { name: 'Timeframe' }));
    expect(
      group
        .getAllByRole('radio')
        .map(option => [
          option.textContent,
          option.getAttribute('aria-checked'),
        ]),
    ).toEqual([
      ['Hour', 'true'],
      ['Day', 'false'],
      ['Week', 'false'],
      ['Month', 'false'],
      ['Year', 'false'],
    ]);

    await userEvent.click(group.getByRole('radio', { name: 'Week' }));
    expect(onTimeframeChange).toHaveBeenCalledWith('week');
    // The one that is shown cannot be switched off.
    await userEvent.click(group.getByRole('radio', { name: 'Hour' }));
    expect(onTimeframeChange).toHaveBeenCalledTimes(1);

    // While the week is read: placeholders, not the graphs of the hour.
    rerender(
      <UsageSection
        details={runningVm}
        points={[]}
        history={{ loading: true, refresh }}
        timeframe="week"
        onTimeframeChange={onTimeframeChange}
      />,
    );
    expect(
      screen.getAllByRole('progressbar', { name: /Loading .* usage/ }),
    ).toHaveLength(5);
    expect(screen.getByRole('radio', { name: 'Week' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // Nothing recorded: named by the timeframe, whatever the guest does now.
    rerender(
      <UsageSection
        details={stoppedContainer}
        points={[]}
        history={loaded(weekOfNothing)}
        timeframe="week"
        onTimeframeChange={onTimeframeChange}
      />,
    );
    expect(
      screen.getAllByText('Proxmox has recorded no data for the last week.'),
    ).toHaveLength(5);
    rerender(
      <UsageSection
        details={runningVm}
        points={[]}
        history={loaded({ ...weekOfNothing, timeframe: 'year' })}
        timeframe="year"
        onTimeframeChange={onTimeframeChange}
      />,
    );
    expect(
      screen.getAllByText('Proxmox has recorded no data for the last year.'),
    ).toHaveLength(4);
    expect(
      within(card('Disk usage')).getByText(
        'Proxmox does not report the disk usage of this virtual machine.',
      ),
    ).toBeInTheDocument();
  });

  it('writes the time axis by timeframe', () => {
    // 2027-01-15 08:00:00 UTC, in the time zone and language of the reader.
    const time = HISTORY_START;
    const local = (options: Intl.DateTimeFormatOptions) =>
      new Date(time * 1000).toLocaleString([], options);

    expect(formatAxisTime(time)).toBe(formatClock(time));
    expect(formatAxisTime(time, 'hour')).toBe(formatClock(time));
    expect(formatAxisTime(time, 'day')).toBe(
      local({ weekday: 'short', hour: '2-digit', minute: '2-digit' }),
    );
    expect(formatAxisTime(time, 'week')).toBe(
      local({ month: 'short', day: 'numeric' }),
    );
    expect(formatAxisTime(time, 'month')).toBe(formatAxisTime(time, 'week'));
    expect(formatAxisTime(time, 'year')).toBe(
      local({ month: 'short', year: 'numeric' }),
    );
    expect(formatAxisTime(time, 'year')).toMatch(/2027/);

    // The pointer says the day as well, once it is not obvious.
    expect(formatPointTime(time, 'week')).toBe(
      local({ dateStyle: 'medium', timeStyle: 'short' }),
    );
    expect(formatPointTime(time)).toBe(
      new Date(time * 1000).toLocaleTimeString(),
    );
  });
});
