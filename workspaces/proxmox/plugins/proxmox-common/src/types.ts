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
 * An amount in use out of a total, in bytes.
 *
 * @public
 */
export type ProxmoxUsage = {
  used: number;
  total: number;
};

/**
 * What every details response says about where the data came from.
 *
 * @public
 */
export type ProxmoxDetailsBase = {
  /** Title of the Proxmox connection the details were read from. */
  connectionTitle: string;
  /** Host and port of the instance, for example `pve.example.com:8006`. */
  instance: string;
  /** Link to the object in the Proxmox web interface. */
  webUrl: string;
  /**
   * References of the catalog entities that refer to the object. Only set by
   * the inventory API, and limited to entities the caller may read.
   */
  entityRefs?: string[];
};

/**
 * A virtual machine or container as it appears in a list.
 *
 * @public
 */
export type ProxmoxGuestSummary = {
  type: 'vm' | 'container';
  vmid: number;
  name?: string;
  /** The node the guest currently runs on. */
  node: string;
  /** Status as Proxmox reports it, for example `running` or `stopped`. */
  status: string;
  template: boolean;
  tags: string[];
};

/**
 * The details of a virtual machine or container. Figures that Proxmox does
 * not report are left out.
 *
 * @public
 */
export type ProxmoxGuestDetails = ProxmoxDetailsBase &
  ProxmoxGuestSummary & {
    /** Current CPU usage as a fraction of the assigned CPUs, 0 to 1. */
    cpu?: number;
    /** Number of assigned CPUs. */
    cpus?: number;
    memory?: ProxmoxUsage;
    swap?: ProxmoxUsage;
    disk?: ProxmoxUsage;
    /** Bytes received and sent since the guest started. */
    netIn?: number;
    netOut?: number;
    /** Bytes read from and written to disk since the guest started. */
    diskRead?: number;
    diskWrite?: number;
    /** Uptime in seconds. */
    uptime?: number;
    /** The lock Proxmox holds on the guest, for example `backup`. */
    lock?: string;
    /** High availability state, when the guest is managed by HA. */
    haState?: string;
    /** The complete configuration, exactly as Proxmox reports it. */
    config: Record<string, string | number>;
  };

/**
 * A node as it appears in a list.
 *
 * @public
 */
export type ProxmoxNodeSummary = {
  node: string;
  /** Status as Proxmox reports it: `online`, `offline` or `unknown`. */
  status: string;
  /** Current CPU usage as a fraction, 0 to 1. */
  cpu?: number;
  /** Number of CPUs. */
  cpus?: number;
  memory?: ProxmoxUsage;
  /** Uptime in seconds. */
  uptime?: number;
};

/**
 * The details of a node. Figures that cannot be read, for example because
 * the node is offline, are left out.
 *
 * @public
 */
export type ProxmoxNodeDetails = ProxmoxDetailsBase &
  ProxmoxNodeSummary & {
    type: 'node';
    /** Version of the Proxmox VE software on the node. */
    pveVersion?: string;
    kernelVersion?: string;
    cpuModel?: string;
    cpuSockets?: number;
    swap?: ProxmoxUsage;
    rootFs?: ProxmoxUsage;
    /** Load average over 1, 5 and 15 minutes. */
    loadAverage?: number[];
    /** The virtual machines and containers on the node. */
    guests: ProxmoxGuestSummary[];
  };

/**
 * The details of a Proxmox VE installation.
 *
 * @public
 */
export type ProxmoxInstanceDetails = ProxmoxDetailsBase & {
  type: 'instance';
  /** Proxmox VE version, for example `8.4.1`. */
  version?: string;
  /** Name of the cluster; absent for a standalone node. */
  clusterName?: string;
  nodes: ProxmoxNodeSummary[];
  vmCount: number;
  containerCount: number;
};

/**
 * The details of the Proxmox object a catalog entity refers to.
 *
 * @public
 */
export type ProxmoxEntityDetails =
  | ProxmoxGuestDetails
  | ProxmoxNodeDetails
  | ProxmoxInstanceDetails;

/**
 * A Proxmox connection in the inventory.
 *
 * @public
 */
export type ProxmoxInventoryInstance = {
  /** Title of the Proxmox connection. */
  connectionTitle: string;
  /** Host and port of the instance, for example `pve.example.com:8006`. */
  instance: string;
  /** Link to the Proxmox web interface. */
  webUrl: string;
  /** Proxmox VE version, for example `8.4.1`. */
  version?: string;
  /** Name of the cluster; absent for a standalone node. */
  clusterName?: string;
  nodeCount: number;
  onlineNodeCount: number;
  vmCount: number;
  containerCount: number;
  /** References of the catalog entities that refer to the instance. */
  entityRefs: string[];
  /** Why the instance could not be read; its counts are zero then. */
  error?: { name: string; message: string };
};

/**
 * A node in the inventory.
 *
 * @public
 */
export type ProxmoxInventoryNode = ProxmoxNodeSummary & {
  connectionTitle: string;
  /** Host and port of the instance the node belongs to. */
  instance: string;
  /** References of the catalog entities that refer to the node. */
  entityRefs: string[];
};

/**
 * A virtual machine or container in the inventory. Figures that Proxmox does
 * not report are left out.
 *
 * @public
 */
export type ProxmoxInventoryGuest = ProxmoxGuestSummary & {
  connectionTitle: string;
  /** Host and port of the instance the guest belongs to. */
  instance: string;
  /** Current CPU usage as a fraction of the assigned CPUs, 0 to 1. */
  cpu?: number;
  /** Number of assigned CPUs. */
  cpus?: number;
  memory?: ProxmoxUsage;
  /** Uptime in seconds. */
  uptime?: number;
  /** References of the catalog entities that refer to the guest. */
  entityRefs: string[];
};

/**
 * The instances, nodes, virtual machines and containers of all configured
 * Proxmox connections.
 *
 * @public
 */
export type ProxmoxInventory = {
  instances: ProxmoxInventoryInstance[];
  nodes: ProxmoxInventoryNode[];
  guests: ProxmoxInventoryGuest[];
  /**
   * Set when the catalog could not be asked which entities refer to the
   * resources; every `entityRefs` is empty then.
   */
  catalogError?: string;
};
