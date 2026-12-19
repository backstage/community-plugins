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
  ProxmoxUsagePoint,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/** A line of a chart. */
export type ChartSeries = {
  key: keyof ProxmoxUsagePoint;
  label: string;
};

/**
 * The lines of a chart differ by colour and, from the second on, by a dashed
 * stroke, so that they can be told apart without seeing the colours.
 */
const STROKES = [
  { color: 'var(--bui-fg-announcement)', dash: undefined },
  { color: 'var(--bui-fg-warning)', dash: '6 3' },
];

const TEXT = {
  fill: 'var(--bui-fg-secondary)',
  fontSize: 'var(--bui-font-size-2)',
  fontFamily: 'var(--bui-font-regular)',
};

/** Formats a point in time as the time of day, `14:05`. */
export function formatClock(seconds: number): string {
  return new Date(seconds * 1000).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatClockWithSeconds(seconds: number): string {
  return new Date(seconds * 1000).toLocaleTimeString();
}

/** What the time axis says for each timeframe. */
const AXIS_FORMATS: Record<
  Exclude<ProxmoxUsageTimeframe, 'hour'>,
  Intl.DateTimeFormatOptions
> = {
  // More than a day is recorded, so the time alone could be yesterday's.
  day: { weekday: 'short', hour: '2-digit', minute: '2-digit' },
  week: { month: 'short', day: 'numeric' },
  month: { month: 'short', day: 'numeric' },
  year: { month: 'short', year: 'numeric' },
};

/**
 * Formats a point in time for the time axis: the time of day for the last
 * hour, `Sat 14:00` for a day, `Dec 19` for a week or month, `Dec 2026` for
 * a year.
 */
export function formatAxisTime(
  seconds: number,
  timeframe: ProxmoxUsageTimeframe = 'hour',
): string {
  return timeframe === 'hour'
    ? formatClock(seconds)
    : new Date(seconds * 1000).toLocaleString([], AXIS_FORMATS[timeframe]);
}

/** Formats a point in time for the tooltip. */
export function formatPointTime(
  seconds: number,
  timeframe: ProxmoxUsageTimeframe = 'hour',
): string {
  return timeframe === 'hour'
    ? formatClockWithSeconds(seconds)
    : new Date(seconds * 1000).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
}

/** Steps of a byte axis, in multiples of the unit the largest value has. */
const BINARY_STEPS = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 250, 500];

/**
 * The ticks of an axis of bytes, so that it reads `512 MiB, 1 GiB, 1.5 GiB`
 * and not `524.5 MiB, 1.02 GiB`: round numbers in binary units.
 */
export function binaryTicks(max: number): number[] {
  if (!Number.isFinite(max) || max <= 0) {
    return [0, 1];
  }
  const unit = 1024 ** Math.floor(Math.log(max) / Math.log(1024));
  const step =
    (BINARY_STEPS.find(candidate => max / (candidate * unit) <= 4) ?? 1024) *
    unit;
  const count = Math.ceil(max / step - 1e-9);
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

/**
 * A graph of usage over time that fills the width of its container. Points
 * that lack a value leave a gap in the line.
 */
export function UsageChart(props: {
  points: ProxmoxUsagePoint[];
  series: ChartSeries[];
  /** Formats a value for the axis and the tooltip. */
  format: (value: number) => string;
  /** The upper end of the value axis; the largest value by default. */
  max?: number;
  /** Whether the values are bytes, which get an axis in binary units. */
  binary?: boolean;
  /** What the points cover; the last hour by default. */
  timeframe?: ProxmoxUsageTimeframe;
  height?: number;
}) {
  const { points, series, format, max, timeframe } = props;

  let ticks: number[] | undefined;
  if (props.binary) {
    const largest = Math.max(
      0,
      ...points.flatMap(point =>
        series.map(line => (point[line.key] as number | undefined) ?? 0),
      ),
    );
    ticks = binaryTicks(max ?? largest);
  }
  // A total is the end of the axis, even if it is not a round number.
  if (ticks && max !== undefined) {
    ticks = ticks.filter(tick => tick <= max);
  }
  const top = max ?? ticks?.[ticks.length - 1];

  return (
    <ResponsiveContainer width="100%" height={props.height ?? 180}>
      <AreaChart
        data={points}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        accessibilityLayer
      >
        <CartesianGrid stroke="var(--bui-border-1)" vertical={false} />
        <XAxis
          dataKey="time"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={time => formatAxisTime(time, timeframe)}
          tick={TEXT}
          stroke="var(--bui-border-2)"
          minTickGap={40}
        />
        <YAxis
          domain={[0, top ?? 'auto']}
          ticks={ticks}
          tickFormatter={format}
          // One line per label; the axis is wide enough for `1023.9 KiB/s`.
          tick={{ ...TEXT, width: 200 }}
          stroke="var(--bui-border-2)"
          width={88}
        />
        <Tooltip
          isAnimationActive={false}
          labelFormatter={label => formatPointTime(Number(label), timeframe)}
          formatter={value => format(Number(value))}
          contentStyle={{
            background: 'var(--bui-bg-neutral-1)',
            border: '1px solid var(--bui-border-2)',
            borderRadius: 'var(--bui-radius-2)',
            color: 'var(--bui-fg-primary)',
            fontSize: 'var(--bui-font-size-2)',
          }}
          labelStyle={{ color: 'var(--bui-fg-secondary)' }}
        />
        {series.length > 1 && (
          <Legend
            iconType="plainline"
            wrapperStyle={{ fontSize: 'var(--bui-font-size-2)' }}
          />
        )}
        {series.map((line, index) => {
          const stroke = STROKES[index % STROKES.length];
          return (
            <Area
              key={line.key}
              type="monotone"
              dataKey={line.key}
              name={line.label}
              stroke={stroke.color}
              strokeWidth={2}
              strokeDasharray={stroke.dash}
              fill={stroke.color}
              fillOpacity={index === 0 ? 0.12 : 0}
              dot={false}
              // A new point every few seconds must not replay the animation.
              isAnimationActive={false}
            />
          );
        })}
      </AreaChart>
    </ResponsiveContainer>
  );
}
