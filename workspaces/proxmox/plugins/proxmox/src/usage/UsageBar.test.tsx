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

import { render, screen } from '@testing-library/react';
import { AmountUsage, CpuUsage, UsageBar, usageLevel } from './UsageBar';

const GIB = 1024 ** 3;

describe('UsageBar', () => {
  it('exposes its value and says it in text', () => {
    render(<UsageBar fraction={0.25} label="Memory" text="1 GiB of 4 GiB" />);

    const meter = screen.getByRole('meter', { name: 'Memory' });
    expect(meter).toHaveAttribute('aria-valuenow', '25');
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '100');
    expect(meter).toHaveAttribute('aria-valuetext', '1 GiB of 4 GiB');
    expect(meter).toHaveAttribute('data-level', 'normal');
    expect(meter.firstElementChild).toHaveStyle({ width: '25%' });
    expect(screen.getByText('1 GiB of 4 GiB')).toBeInTheDocument();
  });

  it('changes its appearance at 75 % and at 90 %, and stays within its track', () => {
    expect(usageLevel(0.749)).toBe('normal');
    expect(usageLevel(0.75)).toBe('warning');
    expect(usageLevel(0.899)).toBe('warning');
    expect(usageLevel(0.9)).toBe('danger');

    render(
      <>
        <UsageBar fraction={0.8} label="Warm" text="80 %" />
        <UsageBar fraction={1.7} label="Full" text="170 %" />
        <UsageBar fraction={-1} label="Empty" text="none" />
      </>,
    );
    expect(screen.getByRole('meter', { name: 'Warm' })).toHaveAttribute(
      'data-level',
      'warning',
    );
    const full = screen.getByRole('meter', { name: 'Full' });
    expect(full).toHaveAttribute('data-level', 'danger');
    expect(full).toHaveAttribute('aria-valuenow', '100');
    expect(full.firstElementChild).toHaveStyle({ width: '100%' });
    expect(screen.getByRole('meter', { name: 'Empty' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });

  it('shows CPU and amounts as bars while there is a usage, and as text otherwise', () => {
    const { rerender } = render(
      <>
        <CpuUsage cpu={0.125} cpus={4} />
        <AmountUsage usage={{ used: 3 * GIB, total: 4 * GIB }} label="Memory" />
      </>,
    );
    expect(screen.getByRole('meter', { name: 'CPU' })).toHaveAttribute(
      'aria-valuetext',
      '12.5 % of 4 CPUs',
    );
    expect(screen.getByRole('meter', { name: 'Memory' })).toHaveAttribute(
      'aria-valuetext',
      '75 % - 3 GiB of 4 GiB',
    );

    // In a table: the short form, with the full text on hover.
    rerender(
      <>
        <CpuUsage compact cpu={0.125} cpus={4} />
        <AmountUsage
          compact
          usage={{ used: 3 * GIB, total: 4 * GIB }}
          label="Memory"
        />
      </>,
    );
    expect(screen.getByText('12.5 %')).toBeInTheDocument();
    expect(screen.getByText('75 %')).toBeInTheDocument();
    expect(screen.getByTitle('75 % - 3 GiB of 4 GiB')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Memory' })).toHaveAttribute(
      'aria-valuetext',
      '75 % - 3 GiB of 4 GiB',
    );

    // Stopped: what is configured, without a bar.
    rerender(
      <>
        <CpuUsage cpu={0} cpus={4} active={false} />
        <AmountUsage
          usage={{ used: 0, total: 4 * GIB }}
          label="Memory"
          active={false}
        />
      </>,
    );
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(screen.getByText('4 CPUs')).toBeInTheDocument();
    expect(screen.getByText('4 GiB')).toBeInTheDocument();

    // Not reported at all.
    rerender(
      <>
        <CpuUsage cpu={undefined} cpus={undefined} />
        <AmountUsage usage={undefined} label="Disk" />
      </>,
    );
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(screen.getAllByText('unavailable')).toHaveLength(2);
  });
});
