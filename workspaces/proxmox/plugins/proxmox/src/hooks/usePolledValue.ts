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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ProxmoxNotAllowedError, useProxmoxAccess } from './useProxmoxAccess';

/** How often a view that shows live graphs reads its values again. */
export const LIVE_INTERVAL_MS = 5_000;

/** How often the recorded usage history is read again. */
export const HISTORY_INTERVAL_MS = 60_000;

/** How often a value is read again while the page is visible. */
export const REFRESH_INTERVAL_MS = 30_000;

/** The state of a value that is read from the backend and kept fresh. */
export type PolledValue<T> = {
  /** The last value that was read; kept while it is read again. */
  value?: T;
  /** Why the last attempt failed. */
  error?: Error;
  /** Whether the value is being read right now. */
  loading: boolean;
  /**
   * Whether the value was not asked for because the user lacks a permission
   * for it. The error then says which.
   */
  denied?: boolean;
  /** Reads the value again. */
  refresh: () => void;
};

/** A missing object stays missing; asking again every 30 seconds is noise. */
function isPermanent(error: Error | undefined): boolean {
  const status = (error as { response?: { status?: number } } | undefined)
    ?.response?.status;
  return status === 404 || status === 403;
}

/**
 * Reads a value when the view is shown, again on request, and periodically
 * while the page is visible. The last value stays while it is read again.
 *
 * @param fetcher - must be stable (memoized); a new function starts over
 * @param options - `intervalMs`: how often to read again, 30 seconds by
 * default. `needs`: the permissions the backend asks for; the value is not
 * read when the user is known to lack one.
 */
export function usePolledValue<T>(
  fetcher: () => Promise<T>,
  options?: { intervalMs?: number; needs?: string[] },
): PolledValue<T> {
  const intervalMs = options?.intervalMs ?? REFRESH_INTERVAL_MS;
  const access = useProxmoxAccess(options?.needs);
  const blocked = access.pending || access.denied !== undefined;
  const [state, setState] = useState<{
    value?: T;
    error?: Error;
    loading: boolean;
  }>({ loading: true });
  const latestRequest = useRef(0);
  const lastError = useRef<Error>();

  const refresh = useCallback(() => {
    if (blocked) {
      return;
    }
    latestRequest.current += 1;
    const request = latestRequest.current;
    setState(previous => ({ ...previous, loading: true }));
    fetcher().then(
      value => {
        if (request === latestRequest.current) {
          lastError.current = undefined;
          setState({ value, loading: false });
        }
      },
      error => {
        if (request === latestRequest.current) {
          lastError.current = error;
          setState({ error, loading: false });
        }
      },
    );
  }, [fetcher, blocked]);

  useEffect(() => {
    setState({ loading: true });
    lastError.current = undefined;
    if (blocked) {
      return undefined;
    }
    refresh();

    const interval = setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        !isPermanent(lastError.current)
      ) {
        refresh();
      }
    }, intervalMs);

    return () => {
      clearInterval(interval);
      // Results that arrive after the view is gone are dropped.
      latestRequest.current += 1;
    };
  }, [refresh, intervalMs, blocked]);

  const refused = useMemo(
    () =>
      access.denied === undefined
        ? undefined
        : new ProxmoxNotAllowedError(access.denied),
    [access.denied],
  );
  if (refused) {
    return { error: refused, loading: false, denied: true, refresh };
  }
  return { ...state, refresh };
}
