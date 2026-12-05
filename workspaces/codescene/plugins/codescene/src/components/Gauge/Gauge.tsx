/*
 * Copyright 2022 The Backstage Authors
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

import { Tooltip, TooltipTrigger } from '@backstage/ui';
import { Circle } from 'rc-progress';
import { Focusable } from 'react-aria-components';
import styles from './Gauge.module.css';

export type GaugeProps = {
  value: number;
  max: number;
  tooltipDelay?: number;
  tooltipText: string;
};

export type GaugePropsGetColorOptions = {
  value: number;
  max: number;
};

export type GaugePropsGetColor = (args: GaugePropsGetColorOptions) => string;

export const getProgressColor: GaugePropsGetColor = ({ value, max }) => {
  if (isNaN(value)) {
    return '#ddd';
  }

  if (value < max / 3) {
    return 'var(--bui-fg-negative)';
  } else if (value < max * (2 / 3)) {
    return 'var(--bui-fg-warning)';
  }

  return 'var(--bui-fg-positive)';
};

/**
 * Circular Progress Bar
 */
export function Gauge(props: GaugeProps) {
  const { value, max, tooltipDelay, tooltipText } = {
    ...props,
  };

  const asPercentage = (value * 100) / max;
  const displayValue = isNaN(value) ? 'N/A' : `${Math.round(value * 10) / 10}`;
  return (
    <TooltipTrigger delay={0} closeDelay={tooltipDelay ?? 0}>
      <Focusable>
        <div
          className={styles.root}
          role="img"
          aria-label={`${displayValue} out of ${max}`}
        >
          <Circle
            strokeLinecap="butt"
            percent={asPercentage}
            strokeWidth={12}
            trailWidth={12}
            strokeColor={getProgressColor({ value, max })}
            className={styles.circle}
          />
          <div className={styles.overlay}>{displayValue}</div>
        </div>
      </Focusable>
      <Tooltip placement="top">{tooltipText}</Tooltip>
    </TooltipTrigger>
  );
}
