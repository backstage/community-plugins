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

import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import {
  Alert,
  Button,
  Flex,
  Skeleton,
  Text,
  ToggleButton,
  ToggleButtonGroup,
} from '@backstage/ui';
import {
  PROXMOX_USAGE_TIMEFRAMES,
  ProxmoxEntityDetails,
  ProxmoxUsageHistory,
  ProxmoxUsagePoint,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import { errorMessage } from '../components/common';
import { PolledValue } from '../hooks/usePolledValue';
import {
  latestOf,
  noDataReason,
  pointsOf,
  UsageCard,
  usageCardsFor,
} from './usageCards';
import { UsageChart } from './UsageChart';

const TIMEFRAME_LABELS: Record<ProxmoxUsageTimeframe, string> = {
  hour: 'Hour',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  year: 'Year',
};

const GRID = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 26rem), 1fr))',
  gap: 'var(--bui-space-4)',
} as const;

function UsageGraphCard(props: {
  card: UsageCard;
  details: ProxmoxEntityDetails;
  points: ProxmoxUsagePoint[];
  loading: boolean;
  timeframe: ProxmoxUsageTimeframe;
}) {
  const { card, details, loading, timeframe } = props;
  const points = pointsOf(card, props.points);
  const newest = latestOf(card, points);

  let max: number | undefined;
  if (typeof card.max === 'number') {
    max = card.max;
  } else if (card.max) {
    max = newest?.[card.max];
  }

  let content;
  if (points.length) {
    content = (
      <Flex direction="column" gap="2">
        <Text variant="body-medium" weight="bold">
          {card.current(newest!)}
        </Text>
        <UsageChart
          points={points}
          series={card.series}
          format={card.format}
          binary={card.binary}
          max={max}
          timeframe={timeframe}
        />
      </Flex>
    );
  } else if (loading) {
    content = (
      <div role="progressbar" aria-label={`Loading ${card.title} usage`}>
        <Skeleton height={180} />
      </div>
    );
  } else {
    content = (
      <Text color="secondary">{noDataReason(card, details, timeframe)}</Text>
    );
  }

  return <EntityInfoCard title={card.title}>{content}</EntityInfoCard>;
}

/**
 * The usage of a Proxmox object as graphs: the last hour as Proxmox recorded
 * it, continued by the live readings. A history that cannot be read is
 * explained here and does not affect the rest of the page.
 */
export function UsageSection(props: {
  details: ProxmoxEntityDetails;
  /** History and live points, oldest first. */
  points: ProxmoxUsagePoint[];
  history: PolledValue<ProxmoxUsageHistory>;
  /** What the points cover; the last hour by default. */
  timeframe?: ProxmoxUsageTimeframe;
  /** Called with the timeframe the user chooses; without it none is offered. */
  onTimeframeChange?: (timeframe: ProxmoxUsageTimeframe) => void;
}) {
  const { details, points, history, onTimeframeChange } = props;
  const timeframe = props.timeframe ?? 'hour';
  const failed = !history.value && history.error;
  const loading = !history.value && !history.error && !history.denied;
  const missingNodes = history.value?.missingNodes ?? [];
  const missingGuests = history.value?.missingGuests ?? [];

  return (
    <section aria-label="Usage">
      <Flex direction="column" gap="4">
        {onTimeframeChange && (
          <Flex justify="end">
            <ToggleButtonGroup
              aria-label="Timeframe"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[timeframe]}
              onSelectionChange={keys => {
                const [chosen] = [...keys];
                // Choosing what is shown already changes nothing.
                if (chosen && chosen !== timeframe) {
                  onTimeframeChange(chosen as ProxmoxUsageTimeframe);
                }
              }}
            >
              {PROXMOX_USAGE_TIMEFRAMES.map(option => (
                <ToggleButton key={option} id={option}>
                  {TIMEFRAME_LABELS[option]}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Flex>
        )}
        {failed && (
          <Alert
            status="danger"
            icon
            title="The usage history could not be loaded"
            description={errorMessage(history.error!)}
            customActions={
              <Button
                variant="secondary"
                size="small"
                isPending={history.loading}
                onPress={history.refresh}
              >
                Retry
              </Button>
            }
          />
        )}
        {missingNodes.length > 0 && (
          <Alert
            status="warning"
            icon
            title="The graphs do not include all nodes"
            description={`No usage history could be read for: ${missingNodes.join(
              ', ',
            )}`}
          />
        )}
        {missingGuests.length > 0 && (
          <Alert
            status="warning"
            icon
            title="The graphs do not include all guests"
            description={`No usage history could be read for: ${missingGuests.join(
              ', ',
            )}`}
          />
        )}
        {(!failed || points.length > 0) && (
          <div style={GRID}>
            {usageCardsFor(details.type).map(card => (
              <UsageGraphCard
                key={card.title}
                card={card}
                details={details}
                points={points}
                loading={loading}
                timeframe={timeframe}
              />
            ))}
          </div>
        )}
      </Flex>
    </section>
  );
}
