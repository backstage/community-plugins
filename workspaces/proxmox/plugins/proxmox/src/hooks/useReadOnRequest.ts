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
import { useCallback, useEffect, useRef, useState } from 'react';
import { ProxmoxApi, proxmoxApiRef } from '../api/ProxmoxApi';

/**
 * Reads something when it is shown and again on request, without polling.
 * What was read before stays when reading again fails. `read` has to be
 * the same function on every render.
 */
export function useReadOnRequest<T>(read: (api: ProxmoxApi) => Promise<T>): {
  value?: T;
  error?: Error;
  loading: boolean;
  refresh: () => void;
} {
  const proxmoxApi = useApi(proxmoxApiRef);
  const [state, setState] = useState<{
    value?: T;
    error?: Error;
    loading: boolean;
  }>({ loading: true });
  const latest = useRef(0);

  const refresh = useCallback(() => {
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
  }, [proxmoxApi, read]);

  useEffect(() => {
    refresh();
    return () => {
      latest.current += 1;
    };
  }, [refresh]);

  return { ...state, refresh };
}
