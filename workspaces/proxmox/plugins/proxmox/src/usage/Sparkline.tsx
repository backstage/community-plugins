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

import { ProxmoxUsagePoint } from '@backstage-community/plugin-proxmox-common';
import { Line, LineChart, YAxis } from 'recharts';

/**
 * A small graph without axes, to show next to a value how it developed.
 * Renders nothing when there is nothing to draw.
 */
export function Sparkline(props: {
  points: ProxmoxUsagePoint[];
  field: keyof ProxmoxUsagePoint;
  /** What the graph shows, for example "CPU usage over the last hour". */
  label: string;
  /** The upper end of the scale; the largest value by default. */
  max?: number;
}) {
  const { points, field, max } = props;
  if (points.filter(point => point[field] !== undefined).length < 2) {
    return null;
  }

  return (
    <div
      role="img"
      aria-label={props.label}
      style={{ display: 'inline-block', lineHeight: 0 }}
    >
      <LineChart
        width={96}
        height={24}
        data={points}
        margin={{ top: 2, right: 2, bottom: 2, left: 2 }}
      >
        <YAxis hide domain={[0, max ?? 'auto']} />
        <Line
          type="monotone"
          dataKey={field}
          stroke="var(--bui-fg-announcement)"
          strokeWidth={1.5}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </div>
  );
}
