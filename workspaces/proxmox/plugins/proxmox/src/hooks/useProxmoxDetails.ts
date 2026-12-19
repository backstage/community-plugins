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

import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/frontend-plugin-api';
import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';
import { useCallback, useEffect, useRef, useState } from 'react';
import { proxmoxApiRef } from '../api/ProxmoxApi';

/** How often the details are read again while the page is visible. */
export const REFRESH_INTERVAL_MS = 30_000;

/** The state of the Proxmox details of an entity. */
export type ProxmoxDetailsState = {
  /** The last details that were read; kept while they are read again. */
  value?: ProxmoxEntityDetails;
  /** Why the last attempt failed. */
  error?: Error;
  /** Whether the details are being read right now. */
  loading: boolean;
  /** Reads the details again. */
  refresh: () => void;
};

/** A missing object stays missing; asking again every 30 seconds is noise. */
function isNotFound(error: Error | undefined): boolean {
  return (
    (error as { response?: { status?: number } } | undefined)?.response
      ?.status === 404
  );
}

/**
 * Reads the Proxmox details of an entity when the view is shown, again on
 * request, and periodically while the page is visible.
 */
export function useProxmoxDetails(entity: Entity): ProxmoxDetailsState {
  const proxmoxApi = useApi(proxmoxApiRef);
  const entityRef = stringifyEntityRef(entity);
  const [state, setState] = useState<{
    value?: ProxmoxEntityDetails;
    error?: Error;
    loading: boolean;
  }>({ loading: true });
  const latestRequest = useRef(0);
  const lastError = useRef<Error>();

  const refresh = useCallback(() => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    setState(previous => ({ ...previous, loading: true }));
    proxmoxApi.getEntityDetails(entityRef).then(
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
  }, [proxmoxApi, entityRef]);

  useEffect(() => {
    setState({ loading: true });
    lastError.current = undefined;
    refresh();

    const interval = setInterval(() => {
      if (
        document.visibilityState === 'visible' &&
        !isNotFound(lastError.current)
      ) {
        refresh();
      }
    }, REFRESH_INTERVAL_MS);

    return () => {
      clearInterval(interval);
      // Results that arrive after the view is gone are dropped.
      latestRequest.current += 1;
    };
  }, [refresh]);

  return { ...state, refresh };
}
