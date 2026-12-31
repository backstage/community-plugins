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
  proxmoxUsageReadPermission,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';
import { ReactNode, useCallback, useMemo, useState } from 'react';
import { HISTORY_INTERVAL_MS, usePolledValue } from '../hooks/usePolledValue';
import { UsageSection } from './UsageSection';
import { useUsageSeries } from './useUsageSeries';

/** Reads the usage history of an object over a timeframe. */
export type UsageHistoryFetcher = (
  timeframe: ProxmoxUsageTimeframe,
) => Promise<ProxmoxUsageHistory>;

/**
 * The usage section of a detail view: reads the history of the chosen
 * timeframe once a minute and renders the graphs once the details are there.
 * The last hour, with which it opens, is continued with every new reading of
 * the live details; longer timeframes show what Proxmox recorded.
 *
 * A user who may not read the history gets the graphs of the live details,
 * from when the view was opened, and no timeframe to choose.
 *
 * @param key - identifies the object the details belong to
 * @param fetchHistory - must be stable (memoized)
 * @param reachedWith - the permission the details were read with, which
 * the history needs as well
 */
export function useUsageSection(
  key: string,
  details: ProxmoxEntityDetails | undefined,
  fetchHistory: UsageHistoryFetcher,
  reachedWith: string,
): ReactNode {
  const [timeframe, setTimeframe] = useState<ProxmoxUsageTimeframe>('hour');
  const polled = usePolledValue(
    useCallback(() => fetchHistory(timeframe), [fetchHistory, timeframe]),
    {
      intervalMs: HISTORY_INTERVAL_MS,
      needs: useMemo(
        () => [reachedWith, proxmoxUsageReadPermission.name],
        [reachedWith],
      ),
    },
  );
  // After another timeframe was chosen, the history read before is not it.
  const history = {
    ...polled,
    // Not being allowed is no failure of the graphs.
    error: polled.denied ? undefined : polled.error,
    value: polled.value?.timeframe === timeframe ? polled.value : undefined,
  };
  // The live readings are kept while a longer timeframe is shown, so that
  // the hour continues without a gap when it is chosen again.
  const live = useUsageSeries(
    key,
    details,
    timeframe === 'hour' ? history.value : undefined,
  );
  const points = timeframe === 'hour' ? live : history.value?.points ?? [];

  return details ? (
    <UsageSection
      details={details}
      points={points}
      history={history}
      timeframe={timeframe}
      onTimeframeChange={polled.denied ? undefined : setTimeframe}
    />
  ) : null;
}
