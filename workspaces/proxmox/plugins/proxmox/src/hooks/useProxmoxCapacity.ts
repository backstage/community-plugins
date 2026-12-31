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
  proxmoxInventoryReadPermission,
  ProxmoxCapacity,
  proxmoxCapacityReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxApi } from '../api/ProxmoxApi';
import { useReadOnRequest } from './useReadOnRequest';

const readCapacity = (api: ProxmoxApi) => api.getCapacity();
const NEEDS = [
  proxmoxInventoryReadPermission.name,
  proxmoxCapacityReadPermission.name,
];

/**
 * Reads the capacity when it is shown and again on request. It reads a
 * month of history per storage, so it is not read periodically.
 */
export function useProxmoxCapacity(): {
  value?: ProxmoxCapacity;
  error?: Error;
  loading: boolean;
  denied?: boolean;
  refresh: () => void;
} {
  return useReadOnRequest(readCapacity, NEEDS);
}
