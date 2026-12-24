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
import {
  ProxmoxEntityDetails,
  proxmoxEntityReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { useCallback } from 'react';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { PolledValue, usePolledValue } from './usePolledValue';

export { REFRESH_INTERVAL_MS } from './usePolledValue';

const NEEDS = [proxmoxEntityReadPermission.name];

/** The state of the Proxmox details of an entity. */
export type ProxmoxDetailsState = PolledValue<ProxmoxEntityDetails>;

/**
 * Reads the Proxmox details of an entity when the view is shown, again on
 * request, and periodically while the page is visible.
 */
export function useProxmoxDetails(
  entity: Entity,
  options?: { intervalMs?: number },
): ProxmoxDetailsState {
  const proxmoxApi = useApi(proxmoxApiRef);
  const entityRef = stringifyEntityRef(entity);
  return usePolledValue(
    useCallback(
      () => proxmoxApi.getEntityDetails(entityRef),
      [proxmoxApi, entityRef],
    ),
    { ...options, needs: NEEDS },
  );
}
