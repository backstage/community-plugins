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
  ProxmoxGuestInfo,
  proxmoxGuestInfoReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { useCallback } from 'react';
import { PolledValue, usePolledValue } from '../hooks/usePolledValue';

/**
 * How often a guest is asked about itself. Its addresses rarely change, and
 * asking the QEMU guest agent is slow compared to everything else.
 */
export const GUEST_INFO_INTERVAL_MS = 60_000;

const NEEDS = [proxmoxGuestInfoReadPermission.name];

/** Reads the information of a guest. */
export type GuestInfoFetcher = () => Promise<ProxmoxGuestInfo>;

/** Whether the details are those of a guest that can be asked. */
export function isRunningGuest(details: ProxmoxEntityDetails | undefined) {
  return (
    (details?.type === 'vm' || details?.type === 'container') &&
    details.status === 'running' &&
    !details.template
  );
}

/**
 * What a guest reports from the inside. Only a running guest is asked; it is
 * asked again once a minute and whenever it starts. `denied` says that it
 * was not asked because the user may not read it.
 *
 * @param fetchInfo - must be stable (memoized)
 */
export function useGuestInfo(
  details: ProxmoxEntityDetails | undefined,
  fetchInfo: GuestInfoFetcher,
): PolledValue<ProxmoxGuestInfo | undefined> {
  const running = isRunningGuest(details);
  return usePolledValue(
    useCallback(
      async () => (running ? fetchInfo() : undefined),
      [running, fetchInfo],
    ),
    { intervalMs: GUEST_INFO_INTERVAL_MS, needs: NEEDS },
  );
}

const isLinkLocal = (address: string) =>
  /^fe[89ab][0-9a-f]:/i.test(address) || address.startsWith('169.254.');

/**
 * The addresses a guest can be reached at: without the prefix length and
 * without link-local addresses, IPv4 first.
 */
export function reachableAddresses(info: ProxmoxGuestInfo | undefined) {
  const addresses = (info?.interfaces ?? [])
    .flatMap(item => item.addresses)
    .map(address => address.split('/')[0])
    .filter(address => address && !isLinkLocal(address));
  return [...new Set(addresses)].sort(
    (a, b) => Number(a.includes(':')) - Number(b.includes(':')),
  );
}
