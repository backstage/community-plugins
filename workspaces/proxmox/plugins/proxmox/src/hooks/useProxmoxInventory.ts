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
import {
  ProxmoxInventory,
  proxmoxInventoryReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { useCallback, useRef } from 'react';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { PolledValue, usePolledValue } from './usePolledValue';

/**
 * Reads the inventory of all Proxmox connections when the page is shown,
 * again on request, and periodically while the page is visible. The backend
 * may answer from what it read a few seconds ago; a read on request asks it
 * for what Proxmox says now.
 */
const NEEDS = [proxmoxInventoryReadPermission.name];

export function useProxmoxInventory(): PolledValue<ProxmoxInventory> {
  const proxmoxApi = useApi(proxmoxApiRef);
  const requested = useRef(false);
  const polled = usePolledValue(
    useCallback(() => {
      const fresh = requested.current;
      requested.current = false;
      return proxmoxApi.getInventory(fresh ? { fresh: true } : undefined);
    }, [proxmoxApi]),
    { needs: NEEDS },
  );
  const { refresh: read } = polled;
  const refresh = useCallback(() => {
    requested.current = true;
    read();
  }, [read]);
  return { ...polled, refresh };
}
