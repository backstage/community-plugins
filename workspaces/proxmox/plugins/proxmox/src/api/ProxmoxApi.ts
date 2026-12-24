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

import { createApiRef } from '@backstage/frontend-plugin-api';
import {
  ProxmoxAccess,
  ProxmoxCapacity,
  ProxmoxEntityDetails,
  ProxmoxGuestDetails,
  ProxmoxGuestInfo,
  ProxmoxGuestProtection,
  ProxmoxInstanceDetails,
  ProxmoxInstanceHealth,
  ProxmoxInventory,
  ProxmoxMaintenance,
  ProxmoxOsTemplateList,
  ProxmoxPoolList,
  ProxmoxNodeDetails,
  ProxmoxPowerAction,
  ProxmoxPowerResult,
  ProxmoxReport,
  ProxmoxTaskList,
  ProxmoxUsageHistory,
  ProxmoxUsageTimeframe,
} from '@backstage-community/plugin-proxmox-common';

/**
 * Reads Proxmox details from the Proxmox backend plugin.
 *
 * @public
 */
export interface ProxmoxApi {
  /**
   * Reads the live details of the Proxmox object the given entity refers to
   * through its `proxmox.com/` annotations.
   *
   * @param entityRef - an entity reference such as `component:default/shop`
   */
  getEntityDetails(entityRef: string): Promise<ProxmoxEntityDetails>;

  /**
   * Reads the instances, nodes, virtual machines and containers of all
   * configured Proxmox connections. Requires the
   * `proxmox.inventory.read` permission. The backend may answer from what
   * it read from Proxmox a few seconds ago; `fresh` asks it to read now.
   */
  getInventory(options?: { fresh?: boolean }): Promise<ProxmoxInventory>;

  /**
   * Says what the user may do with the Proxmox plugins, before any resource
   * is named, so that a view can leave out what would be refused. Optional:
   * with an implementation that lacks it, the views leave nothing out and
   * the backend decides.
   */
  getAccess?(): Promise<ProxmoxAccess>;

  /**
   * Reads the resource pools of all connections, for a form to choose from.
   * Requires the `proxmox.inventory.read` permission, and lists what it
   * covers.
   */
  getPools(): Promise<ProxmoxPoolList>;

  /**
   * Reads the container templates on the storages of all connections, for a
   * form to choose from. Requires the `proxmox.inventory.read` permission,
   * and lists what it covers.
   */
  getOsTemplates(): Promise<ProxmoxOsTemplateList>;

  /**
   * Reads the report: where Proxmox and the catalog have drifted apart, and
   * which guests hold resources they do not use. Requires the
   * `proxmox.inventory.read` permission, and is about what it covers.
   */
  getReport(): Promise<ProxmoxReport>;

  /**
   * Reads the capacity: how much of each node and instance is promised to
   * guests, and when the storages run full. Requires the
   * `proxmox.inventory.read` permission, and lists what it covers.
   */
  getCapacity(): Promise<ProxmoxCapacity>;

  /**
   * Reads what is pending on the nodes: package updates, and a reboot into
   * a newer kernel. Requires the `proxmox.inventory.read` permission, and
   * lists the nodes it covers.
   */
  getMaintenance(): Promise<ProxmoxMaintenance>;

  /**
   * Reads the details of an instance, given by its host and port. Requires
   * the `proxmox.inventory.read` permission.
   */
  getInstanceDetails(instance: string): Promise<ProxmoxInstanceDetails>;

  /**
   * Reads the details of a node of an instance. Requires the
   * `proxmox.inventory.read` permission.
   */
  getNodeDetails(instance: string, node: string): Promise<ProxmoxNodeDetails>;

  /**
   * Reads the details of a virtual machine or container of an instance.
   * Requires the `proxmox.inventory.read` permission.
   */
  getGuestDetails(instance: string, vmid: number): Promise<ProxmoxGuestDetails>;

  /**
   * Reads the usage Proxmox recorded for the object a catalog entity refers
   * to: over the last hour, or over the given timeframe.
   */
  getEntityUsageHistory(
    entityRef: string,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory>;

  /**
   * Reads the details of one of the guests of an entity that refers to
   * several of them. Fails when the guest is not one of them.
   */
  getEntityGuestDetails(
    entityRef: string,
    vmid: number,
  ): Promise<ProxmoxGuestDetails>;

  /**
   * Reads the usage of one of the guests of an entity that refers to several
   * of them: over the last hour, or over the given timeframe.
   */
  getEntityGuestUsageHistory(
    entityRef: string,
    vmid: number,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory>;

  /**
   * Reads what the virtual machine or container a catalog entity refers to
   * reports from the inside: its IP addresses and, with the QEMU guest agent,
   * its hostname and operating system. With an id, the same for one of the
   * guests of an entity that refers to several.
   */
  getEntityGuestInfo(
    entityRef: string,
    vmid?: number,
  ): Promise<ProxmoxGuestInfo>;
  /**
   * Reads what a virtual machine or container of an instance reports from
   * the inside. Requires the `proxmox.inventory.read` permission.
   */
  getGuestInfo(instance: string, vmid: number): Promise<ProxmoxGuestInfo>;
  /**
   * Reads the snapshots and backups of the virtual machine or container a
   * catalog entity refers to, and whether a backup job covers it. With an
   * id, the same for one of the guests of an entity that refers to several.
   */
  getEntityGuestProtection(
    entityRef: string,
    vmid?: number,
  ): Promise<ProxmoxGuestProtection>;
  /**
   * Reads the snapshots and backups of a virtual machine or container of an
   * instance. Requires the `proxmox.inventory.read` permission.
   */
  getGuestProtection(
    instance: string,
    vmid: number,
  ): Promise<ProxmoxGuestProtection>;
  /**
   * Reads the health of the instance a catalog entity refers to: quorum and
   * nodes, high availability, Ceph and pending updates.
   */
  getEntityHealth(entityRef: string): Promise<ProxmoxInstanceHealth>;
  /**
   * Reads the health of an instance. Requires the `proxmox.inventory.read`
   * permission.
   */
  getInstanceHealth(instance: string): Promise<ProxmoxInstanceHealth>;
  /**
   * Reads the recent Proxmox tasks of the virtual machine, container or node
   * a catalog entity refers to; with an id, those of one of the guests of an
   * entity that refers to several. With `errorsOnly`, the recent tasks that
   * did not succeed.
   */
  getEntityTasks(
    entityRef: string,
    options?: { vmid?: number; errorsOnly?: boolean },
  ): Promise<ProxmoxTaskList>;
  /**
   * Reads the recent tasks of a virtual machine or container of an instance.
   * Requires the `proxmox.inventory.read` permission.
   */
  getGuestTasks(
    instance: string,
    vmid: number,
    options?: { errorsOnly?: boolean },
  ): Promise<ProxmoxTaskList>;
  /**
   * Reads the recent tasks of a node of an instance. Requires the
   * `proxmox.inventory.read` permission.
   */
  getNodeTasks(
    instance: string,
    node: string,
    options?: { errorsOnly?: boolean },
  ): Promise<ProxmoxTaskList>;
  /**
   * Starts, shuts down, reboots or stops the virtual machine or container a
   * catalog entity refers to, or, with an id, one of the guests of an entity
   * that refers to several. Requires the `proxmox.guest.power` permission.
   */
  setEntityGuestPower(
    entityRef: string,
    action: ProxmoxPowerAction,
    vmid?: number,
  ): Promise<ProxmoxPowerResult>;

  /**
   * Starts, shuts down, reboots or stops a virtual machine or container of
   * an instance. Requires the `proxmox.guest.power` and the
   * `proxmox.inventory.read` permission.
   */
  setGuestPower(
    instance: string,
    vmid: number,
    action: ProxmoxPowerAction,
  ): Promise<ProxmoxPowerResult>;

  /**
   * Reads the usage of the nodes of an instance, taken together, over the
   * last hour or the given timeframe. Requires the `proxmox.inventory.read`
   * permission.
   */
  getInstanceUsageHistory(
    instance: string,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory>;

  /**
   * Reads the usage of a node over the last hour or the given timeframe.
   * Requires the `proxmox.inventory.read` permission.
   */
  getNodeUsageHistory(
    instance: string,
    node: string,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory>;

  /**
   * Reads the usage of a virtual machine or container over the last hour or
   * the given timeframe. Requires the `proxmox.inventory.read` permission.
   */
  getGuestUsageHistory(
    instance: string,
    vmid: number,
    timeframe?: ProxmoxUsageTimeframe,
  ): Promise<ProxmoxUsageHistory>;
}

/**
 * The API the Proxmox views read their data from.
 *
 * @public
 */
export const proxmoxApiRef = createApiRef<ProxmoxApi>().with({
  id: 'plugin.proxmox.service',
  pluginId: 'proxmox',
});
