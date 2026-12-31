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
import { Text } from '@backstage/ui';
import { ReactNode } from 'react';
import {
  formatBytes,
  formatCpu,
  formatPercent,
  formatUsage,
  UNAVAILABLE,
} from '../format';

/** From which share of the total a bar warns, and from which it alarms. */
export const WARNING_LEVEL = 0.75;
export const DANGER_LEVEL = 0.9;

type Level = 'normal' | 'warning' | 'danger';

const COLORS: Record<Level, string> = {
  normal: 'var(--bui-fg-announcement)',
  warning: 'var(--bui-fg-warning)',
  danger: 'var(--bui-fg-negative)',
};

/** How full something is: `normal`, `warning` or `danger`. */
export function usageLevel(fraction: number): Level {
  if (fraction >= DANGER_LEVEL) {
    return 'danger';
  }
  return fraction >= WARNING_LEVEL ? 'warning' : 'normal';
}

/**
 * A bar that is filled in proportion to a usage, with the value next to it
 * as text, so that the bar never is the only way to tell the value.
 */
export function UsageBar(props: {
  /** The share of the total that is used, 0 to 1. */
  fraction: number;
  /** What is measured, for example "Memory". */
  label: string;
  /** The value as text, for example `25 % - 1 GiB of 4 GiB`. */
  text: string;
  /**
   * A shorter text to show where space is tight, as in a table. The full
   * text stays the value of the meter and is shown on hover.
   */
  shortText?: string;
  /** Shown after the text, for example a sparkline. */
  children?: ReactNode;
}) {
  const fraction = Math.min(Math.max(props.fraction, 0), 1);
  const level = usageLevel(fraction);
  const compact = props.shortText !== undefined;

  return (
    <div
      title={compact ? props.text : undefined}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--bui-space-2)',
        minWidth: 0,
        maxWidth: '100%',
        whiteSpace: 'nowrap',
      }}
    >
      <div
        role="meter"
        aria-label={props.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fraction * 100)}
        aria-valuetext={props.text}
        data-level={level}
        style={{
          flex: 'none',
          width: compact ? 40 : 56,
          height: 8,
          borderRadius: 'var(--bui-radius-full)',
          background: 'var(--bui-bg-neutral-3)',
          // Visible in forced-colours mode, where backgrounds are dropped.
          outline: '1px solid var(--bui-border-2)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'block',
            width: `${fraction * 100}%`,
            height: '100%',
            background: COLORS[level],
          }}
        />
      </div>
      <Text
        variant="body-medium"
        color={level === 'normal' ? undefined : level}
        weight={level === 'danger' ? 'bold' : undefined}
        style={{ minWidth: 0 }}
      >
        {props.shortText ?? props.text}
      </Text>
      {props.children}
    </div>
  );
}

/**
 * The CPU usage as a bar while there is one, and the number of CPUs as text
 * otherwise.
 */
export function CpuUsage(props: {
  cpu: number | undefined;
  cpus: number | undefined;
  /** Whether the object is running; a stopped one uses nothing. */
  active?: boolean;
  /** Whether to show the short form for tables: the percentage only. */
  compact?: boolean;
  children?: ReactNode;
}) {
  const { cpu, cpus, active = true } = props;
  if (!active || typeof cpu !== 'number') {
    const text = formatCpu(undefined, cpus);
    return (
      <Text
        variant="body-medium"
        color={text === UNAVAILABLE ? 'secondary' : undefined}
      >
        {text}
      </Text>
    );
  }
  return (
    <UsageBar
      fraction={cpu}
      label="CPU"
      text={formatCpu(cpu, cpus)}
      shortText={props.compact ? formatPercent(cpu) : undefined}
    >
      {props.children}
    </UsageBar>
  );
}

/**
 * A usage with a total (memory, disk, storage) as a bar while there is one,
 * and the total as text otherwise.
 */
export function AmountUsage(props: {
  usage: ProxmoxUsage | undefined;
  label: string;
  active?: boolean;
  /** Whether to show the short form for tables: the percentage only. */
  compact?: boolean;
  children?: ReactNode;
}) {
  const { usage, active = true } = props;
  if (!usage) {
    return (
      <Text variant="body-medium" color="secondary">
        {UNAVAILABLE}
      </Text>
    );
  }
  if (!active || usage.total <= 0) {
    return <Text variant="body-medium">{formatBytes(usage.total)}</Text>;
  }
  return (
    <UsageBar
      fraction={usage.used / usage.total}
      label={props.label}
      text={formatUsage(usage)}
      shortText={
        props.compact ? formatPercent(usage.used / usage.total) : undefined
      }
    >
      {props.children}
    </UsageBar>
  );
}
