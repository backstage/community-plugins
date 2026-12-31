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
  ProxmoxUsagePoint,
} from '@backstage-community/plugin-proxmox-common';
import { useEffect, useState } from 'react';
import {
  appendLiveSample,
  EMPTY_SERIES,
  mergeHistory,
  UsageSeries,
} from './usageSeries';

/**
 * The points of the graphs of one object: its recorded history, continued
 * with a point for every new reading of its live details.
 *
 * @param key - identifies the object; another key starts an empty series
 */
export function useUsageSeries(
  key: string,
  details: ProxmoxEntityDetails | undefined,
  history: ProxmoxUsageHistory | undefined,
): ProxmoxUsagePoint[] {
  const [series, setSeries] = useState<UsageSeries>(EMPTY_SERIES);

  // Another object starts over, before the effects below add its points.
  const [seriesKey, setSeriesKey] = useState(key);
  if (seriesKey !== key) {
    setSeriesKey(key);
    setSeries(EMPTY_SERIES);
  }

  useEffect(() => {
    if (history) {
      setSeries(current => mergeHistory(current, history));
    }
  }, [history]);

  useEffect(() => {
    if (details) {
      setSeries(current => appendLiveSample(current, details, Date.now()));
    }
  }, [details]);

  return series.points;
}
