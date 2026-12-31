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

/**
 * Node.js library for the Proxmox plugin: the connection configuration and
 * the API client shared by the Proxmox backend packages, and the permission
 * rules and conditions for permission policies.
 *
 * @packageDocumentation
 */

export {
  createProxmoxConditionalDecision,
  proxmoxConditions,
} from './permissions/conditions';
export { proxmoxPermissionResourceRef } from './permissions/resource';
export type {
  ProxmoxPermissionResource,
  ProxmoxResourceFilter,
} from './permissions/resource';
export { proxmoxPermissionRules } from './permissions/rules';
export { ProxmoxClient } from './client/ProxmoxClient';
export type {
  ProxmoxFetch,
  ProxmoxParams,
  ProxmoxParamValue,
} from './client/ProxmoxClient';
export { DefaultProxmoxConnectionsService } from './connections/ProxmoxConnectionsService';
export type {
  ProxmoxConnectionQuery,
  ProxmoxConnectionsService,
  SelectedProxmoxConnection,
} from './connections/ProxmoxConnectionsService';
export type {
  ProxmoxAuthMethod,
  ProxmoxAuthValue,
  ProxmoxConnection,
  ProxmoxConnectionConfig,
  ProxmoxConnectionMatch,
} from './connections/proxmoxConnectionType';
export {
  connectionHost,
  resolveProxmoxConnections,
} from './connections/resolveConnections';
export type {
  ProxmoxConnectionSource,
  ResolvedProxmoxConnection,
} from './connections/resolveConnections';
