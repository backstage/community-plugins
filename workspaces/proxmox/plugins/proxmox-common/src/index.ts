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
 * Annotations and API types shared by the Proxmox plugins.
 *
 * @packageDocumentation
 */

export {
  PROXMOX_INSTANCE_ANNOTATION,
  PROXMOX_NODE_ANNOTATION,
  PROXMOX_POOL_ANNOTATION,
  PROXMOX_TAG_ANNOTATION,
  PROXMOX_VMID_ANNOTATION,
} from './annotations';
export {
  parseProxmoxResourceRef,
  PROXMOX_RESOURCE_TYPE,
  proxmoxCapacityReadPermission,
  proxmoxEntityReadPermission,
  proxmoxGuestCreatePermission,
  proxmoxGuestDeletePermission,
  proxmoxGuestInfoReadPermission,
  proxmoxGuestMigratePermission,
  proxmoxGuestPowerPermission,
  proxmoxGuestProtectionReadPermission,
  proxmoxGuestUpdatePermission,
  proxmoxHealthReadPermission,
  proxmoxInventoryReadPermission,
  proxmoxMaintenanceReadPermission,
  proxmoxPermissions,
  proxmoxPoolManagePermission,
  proxmoxReportReadPermission,
  proxmoxTaskReadPermission,
  proxmoxUsageReadPermission,
  stringifyProxmoxResourceRef,
} from './permissions';
export type {
  ProxmoxAccess,
  ProxmoxAccessLevel,
  ProxmoxResourceKind,
  ProxmoxResourceRef,
} from './permissions';
export {
  PROXMOX_POWER_ACTIONS,
  PROXMOX_REPORT_FINDING_KINDS,
  PROXMOX_USAGE_TIMEFRAMES,
} from './types';
export type {
  ProxmoxCephCheck,
  ProxmoxDetailsBase,
  ProxmoxEntityDetails,
  ProxmoxGuestBackup,
  ProxmoxGuestDetails,
  ProxmoxGuestGroupDetails,
  ProxmoxGuestGroupSelector,
  ProxmoxGuestInfo,
  ProxmoxGuestInfoUnavailable,
  ProxmoxGuestInterface,
  ProxmoxGuestProtection,
  ProxmoxGuestProtectionWarning,
  ProxmoxGuestSnapshot,
  ProxmoxGuestSummary,
  ProxmoxHaService,
  ProxmoxCapacity,
  ProxmoxCapacityFigures,
  ProxmoxCapacityInstance,
  ProxmoxCapacityNode,
  ProxmoxCapacityStorage,
  ProxmoxHealthLevel,
  ProxmoxInstanceDetails,
  ProxmoxInstanceHealth,
  ProxmoxInstanceHealthNode,
  ProxmoxInstanceHealthWarning,
  ProxmoxInventory,
  ProxmoxInventoryGuest,
  ProxmoxInventoryInstance,
  ProxmoxInventoryNode,
  ProxmoxInventoryStorage,
  ProxmoxMaintenance,
  ProxmoxMaintenanceNode,
  ProxmoxNodeDetails,
  ProxmoxNodeSummary,
  ProxmoxPowerAction,
  ProxmoxPowerResult,
  ProxmoxReport,
  ProxmoxReportFinding,
  ProxmoxReportFindingKind,
  ProxmoxTask,
  ProxmoxTaskList,
  ProxmoxUsage,
  ProxmoxUsageHistory,
  ProxmoxUsagePoint,
  ProxmoxUsageTimeframe,
  ProxmoxUnavailable,
  ProxmoxInventoryPool,
  ProxmoxPoolList,
  ProxmoxOsTemplate,
  ProxmoxOsTemplateList,
} from './types';
export { PROXMOX_SEARCH_DOCUMENT_TYPE } from './search';
export type { ProxmoxSearchDocument } from './search';
