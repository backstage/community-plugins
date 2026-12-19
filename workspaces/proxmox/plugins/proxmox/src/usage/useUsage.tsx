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
} from '@backstage-community/plugin-proxmox-common';
import { ReactNode } from 'react';
import { HISTORY_INTERVAL_MS, usePolledValue } from '../hooks/usePolledValue';
import { UsageSection } from './UsageSection';
import { useUsageSeries } from './useUsageSeries';

/**
 * The usage section of a detail view: reads the history once a minute,
 * continues it with every new reading of the live details, and renders the
 * graphs once the details are there.
 *
 * @param key - identifies the object the details belong to
 * @param fetchHistory - must be stable (memoized)
 */
export function useUsageSection(
  key: string,
  details: ProxmoxEntityDetails | undefined,
  fetchHistory: () => Promise<ProxmoxUsageHistory>,
): ReactNode {
  const history = usePolledValue(fetchHistory, {
    intervalMs: HISTORY_INTERVAL_MS,
  });
  const points = useUsageSeries(key, details, history.value);

  return details ? (
    <UsageSection details={details} points={points} history={history} />
  ) : null;
}
