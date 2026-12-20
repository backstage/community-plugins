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
  ProxmoxGuestProtection,
  proxmoxGuestProtectionReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { useCallback } from 'react';
import { PolledValue, usePolledValue } from '../hooks/usePolledValue';

/** How often the snapshots and backups of a guest are read again. */
export const PROTECTION_INTERVAL_MS = 60_000;

const NEEDS = [proxmoxGuestProtectionReadPermission.name];

/** Reads the snapshots and backups of a guest. */
export type GuestProtectionFetcher = () => Promise<ProxmoxGuestProtection>;

/**
 * The snapshots and backups of a guest, whether it runs or not. Nothing is
 * read while the details are those of something else. `denied` says that
 * they were not read because the user may not read them.
 *
 * @param fetchProtection - must be stable (memoized)
 */
export function useGuestProtection(
  details: ProxmoxEntityDetails | undefined,
  fetchProtection: GuestProtectionFetcher,
): PolledValue<ProxmoxGuestProtection | undefined> {
  const isGuest = details?.type === 'vm' || details?.type === 'container';
  return usePolledValue(
    useCallback(
      async () => (isGuest ? fetchProtection() : undefined),
      [isGuest, fetchProtection],
    ),
    { intervalMs: PROTECTION_INTERVAL_MS, needs: NEEDS },
  );
}
