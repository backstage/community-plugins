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
  ProxmoxUsagePoint,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import { formatBytes, formatPercent, formatRate, formatUsage } from '../format';
import { ChartSeries } from './UsageChart';

type Field = keyof ProxmoxUsagePoint;

/** One graph card of the usage section. */
export type UsageCard = {
  title: string;
  series: ChartSeries[];
  /** How values are written on the axis and in the tooltip. */
  format: (value: number) => string;
  /** Whether the values are bytes, for an axis in binary units. */
  binary?: boolean;
  /** The upper end of the axis: a fixed value, or the field with the total. */
  max?: number | Field;
  /** The current value, from the newest point. */
  current: (point: ProxmoxUsagePoint) => string;
};

const formatLoad = (value: number) => String(Number(value.toFixed(2)));

const amount =
  (used: Field, total: Field) =>
  (point: ProxmoxUsagePoint): string =>
    point[total]
      ? formatUsage({ used: point[used] ?? 0, total: point[total]! })
      : formatBytes(point[used]);

const CPU: UsageCard = {
  title: 'CPU',
  series: [{ key: 'cpu', label: 'CPU usage' }],
  format: formatPercent,
  max: 1,
  current: point =>
    point.cpus
      ? `${formatPercent(point.cpu)} of ${point.cpus} CPU${
          point.cpus === 1 ? '' : 's'
        }`
      : formatPercent(point.cpu),
};

const NETWORK: UsageCard = {
  title: 'Network',
  series: [
    { key: 'netIn', label: 'In' },
    { key: 'netOut', label: 'Out' },
  ],
  format: formatRate,
  binary: true,
  current: point =>
    `In ${formatRate(point.netIn)}, out ${formatRate(point.netOut)}`,
};

const GUEST_CARDS: UsageCard[] = [
  CPU,
  {
    title: 'Memory',
    series: [{ key: 'memoryUsed', label: 'Memory used' }],
    format: formatBytes,
    binary: true,
    max: 'memoryTotal',
    current: amount('memoryUsed', 'memoryTotal'),
  },
  NETWORK,
  {
    title: 'Disk I/O',
    series: [
      { key: 'diskRead', label: 'Read' },
      { key: 'diskWrite', label: 'Write' },
    ],
    format: formatRate,
    binary: true,
    current: point =>
      `Read ${formatRate(point.diskRead)}, write ${formatRate(
        point.diskWrite,
      )}`,
  },
  {
    title: 'Disk usage',
    series: [{ key: 'diskUsed', label: 'Disk used' }],
    format: formatBytes,
    binary: true,
    max: 'diskTotal',
    current: amount('diskUsed', 'diskTotal'),
  },
];

const NODE_CPU: UsageCard = {
  ...CPU,
  series: [
    { key: 'cpu', label: 'CPU usage' },
    { key: 'ioWait', label: 'I/O wait' },
  ],
};
const NODE_MEMORY: UsageCard = {
  title: 'Memory',
  series: [
    { key: 'memoryUsed', label: 'Memory used' },
    { key: 'swapUsed', label: 'Swap used' },
  ],
  format: formatBytes,
  binary: true,
  max: 'memoryTotal',
  current: amount('memoryUsed', 'memoryTotal'),
};
const ROOT_FILESYSTEM: UsageCard = {
  title: 'Root filesystem',
  series: [{ key: 'diskUsed', label: 'Used' }],
  format: formatBytes,
  binary: true,
  max: 'diskTotal',
  current: amount('diskUsed', 'diskTotal'),
};

const NODE_CARDS: UsageCard[] = [
  NODE_CPU,
  {
    title: 'Load',
    series: [{ key: 'loadAverage', label: 'Load average' }],
    format: formatLoad,
    current: point => formatLoad(point.loadAverage ?? 0),
  },
  NODE_MEMORY,
  NETWORK,
  ROOT_FILESYSTEM,
];

/** An instance has no load of its own; the rest adds up over its nodes. */
const INSTANCE_CARDS: UsageCard[] = [
  NODE_CPU,
  NODE_MEMORY,
  NETWORK,
  ROOT_FILESYSTEM,
];

/** What adds up over the guests of a group; their disks are too different. */
const GROUP_CARDS: UsageCard[] = GUEST_CARDS.filter(
  card => card.title !== 'Disk usage',
);

/** The graph cards for a kind of Proxmox object. */
export function usageCardsFor(type: ProxmoxEntityDetails['type']): UsageCard[] {
  switch (type) {
    case 'node':
      return NODE_CARDS;
    case 'instance':
      return INSTANCE_CARDS;
    case 'guests':
      return GROUP_CARDS;
    default:
      return GUEST_CARDS;
  }
}

/**
 * The newest value of every line of a card. A line may lack a value in the
 * newest point, as a rate does right after a counter was reset.
 */
export function latestOf(
  card: UsageCard,
  points: ProxmoxUsagePoint[],
): ProxmoxUsagePoint | undefined {
  const newest = points[points.length - 1];
  if (!newest) {
    return undefined;
  }
  const latest: ProxmoxUsagePoint = { ...newest };
  for (const { key } of card.series) {
    for (let index = points.length - 1; index >= 0; index--) {
      const value = points[index][key];
      if (value !== undefined) {
        latest[key] = value;
        break;
      }
    }
  }
  return latest;
}

/** The points that have a value for at least one line of a card. */
export function pointsOf(
  card: UsageCard,
  points: ProxmoxUsagePoint[],
): ProxmoxUsagePoint[] {
  return points.filter(point =>
    card.series.some(line => point[line.key] !== undefined),
  );
}

/** Why a card has nothing to draw, as far as that can be told. */
export function noDataReason(
  card: UsageCard,
  details: ProxmoxEntityDetails,
  timeframe: ProxmoxUsageTimeframe = 'hour',
): string {
  if (timeframe !== 'hour') {
    // What is stopped now may have run then, so only the record counts.
    return card.title === 'Disk usage' && details.type === 'vm'
      ? 'Proxmox does not report the disk usage of this virtual machine.'
      : `Proxmox has recorded no data for the last ${timeframe}.`;
  }
  if (details.type === 'guests') {
    return details.runningCount
      ? 'Proxmox has no usage data for these guests.'
      : 'There is no usage data while none of the guests is running.';
  }
  if (details.type === 'vm' || details.type === 'container') {
    const what = details.type === 'vm' ? 'virtual machine' : 'container';
    if (details.status !== 'running') {
      return `There is no usage data while the ${what} is stopped.`;
    }
    if (card.title === 'Disk usage' && details.type === 'vm') {
      return 'Proxmox does not report the disk usage of this virtual machine.';
    }
  }
  if (details.type === 'node' && details.status === 'offline') {
    return 'There is no usage data while the node is offline.';
  }
  return 'Proxmox has recorded no data for the last hour.';
}
