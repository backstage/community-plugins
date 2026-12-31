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

import { useApi } from '@backstage/frontend-plugin-api';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ProxmoxApi, proxmoxApiRef } from '../api/ProxmoxApi';
import { ProxmoxNotAllowedError, useProxmoxAccess } from './useProxmoxAccess';

/**
 * Reads something when it is shown and again on request, without polling.
 * What was read before stays when reading again fails. `read` has to be
 * the same function on every render.
 *
 * @param needs - the permissions the backend asks for; nothing is read when
 * the user is known to lack one, and `denied` says so
 */
export function useReadOnRequest<T>(
  read: (api: ProxmoxApi) => Promise<T>,
  needs?: string[],
): {
  value?: T;
  error?: Error;
  loading: boolean;
  denied?: boolean;
  refresh: () => void;
} {
  const proxmoxApi = useApi(proxmoxApiRef);
  const access = useProxmoxAccess(needs);
  const blocked = access.pending || access.denied !== undefined;
  const [state, setState] = useState<{
    value?: T;
    error?: Error;
    loading: boolean;
  }>({ loading: true });
  const latest = useRef(0);

  const refresh = useCallback(() => {
    if (blocked) {
      return;
    }
    const request = ++latest.current;
    setState(previous => ({ ...previous, loading: true }));
    read(proxmoxApi).then(
      value => {
        if (request === latest.current) {
          setState({ value, loading: false });
        }
      },
      error => {
        if (request === latest.current) {
          // What was read before stays on the page.
          setState(previous => ({ ...previous, error, loading: false }));
        }
      },
    );
  }, [proxmoxApi, read, blocked]);

  useEffect(() => {
    refresh();
    return () => {
      latest.current += 1;
    };
  }, [refresh]);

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
