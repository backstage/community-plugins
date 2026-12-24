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
  /** Current CPU usage as a fraction of the assigned CPUs, 0 to 1. */
  cpu?: number;
  /** Number of assigned CPUs. */
  cpus?: number;
  memory?: ProxmoxUsage;
  /** Usage of the root disk; Proxmox reports it for containers only. */
  disk?: ProxmoxUsage;
  /** The resource pool the guest belongs to. */
  pool?: string;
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
    /**
     * Link to the console of the guest in the Proxmox web interface; only
     * while the guest is running.
     */
    consoleUrl?: string;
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
  /** Usage of the root filesystem. */
  disk?: ProxmoxUsage;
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
    /**
     * Link to the shell of the node in the Proxmox web interface; not for a
     * node that is offline.
     */
    consoleUrl?: string;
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
  | ProxmoxGuestGroupDetails
  | ProxmoxNodeDetails
  | ProxmoxInstanceDetails;

/**
 * How an entity defines its group of guests: by naming their ids, or by
 * selecting them by tag and pool.
 *
 * @public
 */
export type ProxmoxGuestGroupSelector = {
  vmids?: number[];
  /** A guest matches when it has at least one of the tags. */
  tags?: string[];
  pool?: string;
};

/**
 * The virtual machines and containers an entity refers to when it names
 * several of them.
 *
 * @public
 */
export type ProxmoxGuestGroupDetails = ProxmoxDetailsBase & {
  type: 'guests';
  selector: ProxmoxGuestGroupSelector;
  /** The members, sorted by id. */
  guests: ProxmoxGuestSummary[];
  runningCount: number;
  /** CPU usage of the running members, weighted by their CPUs, 0 to 1. */
  cpu?: number;
  /** CPUs of all members. */
  cpus?: number;
  /** Memory in use by the running members, of the memory of all members. */
  memory?: ProxmoxUsage;
  /** Disk usage of the members that report one. */
  disk?: ProxmoxUsage;
  /** Named ids that do not exist on the instance. */
  missing: number[];
};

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
  /** CPU usage over all nodes, weighted by their CPUs, 0 to 1. */
  cpu?: number;
  /** Number of CPUs of all nodes. */
  cpus?: number;
  /** Memory of all nodes. */
  memory?: ProxmoxUsage;
  /** All storages; a shared storage is counted once. */
  storage?: ProxmoxUsage;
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
  /** Uptime in seconds. */
  uptime?: number;
  /**
   * Whether a backup job covers the guest. Left out for templates and when
   * Proxmox could not be asked.
   */
  backupJob?: boolean;
  /** Allocated size of the disk in bytes, as far as Proxmox reports it. */
  diskSize?: number;
  /** References of the catalog entities that refer to the guest. */
  entityRefs: string[];
  /**
   * The owners of those entities, as entity references, each once. Left out
   * by a backend that does not know them.
   */
  ownerRefs?: string[];
};

/**
 * A storage in the inventory. A shared storage, which every node reports, is
 * one entry.
 *
 * @public
 */
export type ProxmoxInventoryStorage = {
  connectionTitle: string;
  /** Host and port of the instance the storage belongs to. */
  instance: string;
  /** Link to the storage in the Proxmox web interface. */
  webUrl: string;
  /** Name of the storage. */
  storage: string;
  /** The nodes that have the storage; several for a shared one. */
  nodes: string[];
  shared: boolean;
  /** The kind of storage, for example `dir`, `lvmthin`, `zfspool`, `nfs`. */
  type?: string;
  /** What it holds, for example `images`, `rootdir`, `backup`, `iso`. */
  content: string[];
  /**
   * Status as Proxmox reports it, usually `available`; `unknown` when it
   * reports none, and `partly available` when the nodes of a shared storage
   * disagree.
   */
  status: string;
  usage?: ProxmoxUsage;
};

/**
 * The instances, nodes, storages, virtual machines and containers of all
 * configured Proxmox connections.
 *
 * @public
 */
export type ProxmoxInventory = {
  instances: ProxmoxInventoryInstance[];
  nodes: ProxmoxInventoryNode[];
  storages: ProxmoxInventoryStorage[];
  guests: ProxmoxInventoryGuest[];
  /**
   * Set when the catalog could not be asked which entities refer to the
   * resources; every `entityRefs` is empty then.
   */
  catalogError?: string;
  /**
   * Set when the permission of the caller covers only some resources, and
   * the lists are limited to those.
   */
  limited?: boolean;
};

/**
 * The usage of a Proxmox object at one point in time. Figures Proxmox did not
 * record are absent.
 *
 * @public
 */
export type ProxmoxUsagePoint = {
  /** Seconds since the Unix epoch. */
  time: number;
  /** CPU usage as a fraction of the CPUs, 0 to 1. */
  cpu?: number;
  /** Number of CPUs. */
  cpus?: number;
  /** Share of CPU time spent waiting for I/O, 0 to 1; nodes only. */
  ioWait?: number;
  /** Load average; nodes only. */
  loadAverage?: number;
  /** Memory in bytes. */
  memoryUsed?: number;
  memoryTotal?: number;
  /** Swap in bytes; nodes only. */
  swapUsed?: number;
  swapTotal?: number;
  /** Root disk of a guest or root filesystem of a node, in bytes. */
  diskUsed?: number;
  diskTotal?: number;
  /** Network traffic in bytes per second. */
  netIn?: number;
  netOut?: number;
  /** Disk traffic in bytes per second; guests only. */
  diskRead?: number;
  diskWrite?: number;
};

/**
 * How far back a usage history goes. Proxmox records about 70 points for
 * each: one a minute for the hour, one a week for the year.
 *
 * @public
 */
export type ProxmoxUsageTimeframe = 'hour' | 'day' | 'week' | 'month' | 'year';

/**
 * The timeframes of a usage history, shortest first.
 *
 * @public
 */
export const PROXMOX_USAGE_TIMEFRAMES: readonly ProxmoxUsageTimeframe[] = [
  'hour',
  'day',
  'week',
  'month',
  'year',
];

/**
 * The usage of a Proxmox object over a timeframe, as Proxmox recorded it,
 * oldest point first.
 *
 * @public
 */
export type ProxmoxUsageHistory = {
  type: 'vm' | 'container' | 'guests' | 'node' | 'instance';
  timeframe: ProxmoxUsageTimeframe;
  points: ProxmoxUsagePoint[];
  /** Nodes of an instance whose history could not be read. */
  missingNodes?: string[];
  /** Members of a guest group whose history could not be read. */
  missingGuests?: number[];
};

/**
 * The changes of the power state that can be requested for a virtual machine
 * or container: `shutdown` asks the guest's operating system to shut down,
 * `stop` ends the guest immediately.
 *
 * @public
 */
export const PROXMOX_POWER_ACTIONS = [
  'start',
  'shutdown',
  'reboot',
  'stop',
] as const;

/**
 * A change of the power state of a virtual machine or container.
 *
 * @public
 */
export type ProxmoxPowerAction = (typeof PROXMOX_POWER_ACTIONS)[number];

/**
 * What became of a request to change the power state of a guest.
 *
 * @public
 */
export type ProxmoxPowerResult = {
  action: ProxmoxPowerAction;
  type: 'vm' | 'container';
  vmid: number;
  name?: string;
  /** The node the guest was on when the request was made. */
  node: string;
  /** The id of the Proxmox task; empty when Proxmox started none. */
  taskId: string;
  /** Whether the task ended, successfully, while the backend waited for it. */
  finished: boolean;
};

/**
 * A network interface as the guest itself reports it.
 *
 * @public
 */
export type ProxmoxGuestInterface = {
  name: string;
  /** Hardware (MAC) address. */
  macAddress?: string;
  /** IP addresses with their prefix length, for example `10.0.0.5/24`. */
  addresses: string[];
};

/**
 * Why a guest reports nothing about itself.
 *
 * @public
 */
export type ProxmoxGuestInfoUnavailable = {
  /**
   * `stopped`: the guest is not running. `agent-disabled`: the QEMU guest
   * agent is not enabled for the virtual machine. `agent-unreachable`: it is
   * enabled, but does not answer. `not-permitted`: the Proxmox connection
   * may not ask.
   */
  reason: 'stopped' | 'agent-disabled' | 'agent-unreachable' | 'not-permitted';
  /** The reason in words, ready to be shown. */
  message: string;
};

/**
 * What a virtual machine or container reports from the inside: its network
 * interfaces and, where the QEMU guest agent provides it, its hostname and
 * operating system.
 *
 * @public
 */
export type ProxmoxGuestInfo = {
  type: 'vm' | 'container';
  vmid: number;
  name?: string;
  /** Without the loopback interface. Empty when nothing is known. */
  interfaces: ProxmoxGuestInterface[];
  hostname?: string;
  /** Name and version of the operating system, as the guest calls it. */
  os?: string;
  /** Kernel release. */
  kernel?: string;
  /** Set when there is nothing to report, with the reason. */
  unavailable?: ProxmoxGuestInfoUnavailable;
};

/**
 * A snapshot of a virtual machine or container.
 *
 * @public
 */
export type ProxmoxGuestSnapshot = {
  name: string;
  /** When it was taken, in seconds since the epoch. */
  time?: number;
  description?: string;
  /** The snapshot this one is based on. */
  parent?: string;
  /** Whether the memory of the running guest was saved with it. */
  withMemory?: boolean;
};

/**
 * A backup archive of a virtual machine or container.
 *
 * @public
 */
export type ProxmoxGuestBackup = {
  /** The volume as Proxmox names it, starting with the storage. */
  volumeId: string;
  storage: string;
  /** When the backup was made, in seconds since the epoch. */
  time: number;
  /** Size in bytes. */
  size?: number;
  /** For example `vma.zst`, `tar.zst` or `pbs-vm`. */
  format?: string;
  notes?: string;
  /** Protected archives are not removed by retention. */
  protected?: boolean;
  /** Result of the last verification, on storages that verify: `ok`, `failed`. */
  verification?: string;
};

/**
 * A part of the protection of a guest that could not be read.
 *
 * @public
 */
export type ProxmoxGuestProtectionWarning = {
  part: 'snapshots' | 'backups' | 'backup-job';
  /** What is missing and why, ready to be shown. */
  message: string;
};

/**
 * How a virtual machine or container is protected: its snapshots, its backup
 * archives, and whether a backup job covers it.
 *
 * @public
 */
export type ProxmoxGuestProtection = {
  type: 'vm' | 'container';
  vmid: number;
  name?: string;
  template: boolean;
  /** Newest first. */
  snapshots: ProxmoxGuestSnapshot[];
  /** The archives in the backup storages of the guest's node, newest first. */
  backups: ProxmoxGuestBackup[];
  /** Whether a backup job covers the guest; left out when not known. */
  backupJob?: boolean;
  /** The parts that could not be read. Empty when everything was read. */
  warnings: ProxmoxGuestProtectionWarning[];
};

/**
 * Something Proxmox did, or is doing, to a guest or on a node.
 *
 * @public
 */
export type ProxmoxTask = {
  /** The id Proxmox gives the task (UPID). */
  id: string;
  /** The kind of task as Proxmox names it, for example `qmstart`, `vzdump`. */
  type: string;
  /** What the task was about, usually the id of a guest. */
  subject?: string;
  /** Who started it, for example `root@pam`. */
  user?: string;
  node: string;
  /** In seconds since the epoch. */
  startTime: number;
  /** In seconds since the epoch; left out while the task runs. */
  endTime?: number;
  outcome: 'running' | 'ok' | 'warning' | 'failed';
  /** What Proxmox says about a task that failed or ended with warnings. */
  message?: string;
};

/**
 * The most recent tasks of a virtual machine, container or node, newest
 * first.
 *
 * @public
 */
export type ProxmoxTaskList = {
  type: 'vm' | 'container' | 'node';
  /** Set for a guest. */
  vmid?: number;
  /** The node the tasks were read from. */
  node: string;
  /** Whether only tasks that did not succeed were asked for. */
  errorsOnly: boolean;
  tasks: ProxmoxTask[];
};

/**
 * How healthy a Proxmox instance is, taken as a whole.
 *
 * @public
 */
export type ProxmoxHealthLevel = 'ok' | 'warning' | 'critical';

/**
 * A node of an instance, as its health sees it.
 *
 * @public
 */
export type ProxmoxInstanceHealthNode = {
  node: string;
  /** As Proxmox reports it: `online`, `offline` or `unknown`. */
  status: string;
  /**
   * How many package updates are pending, as of the last time the node
   * refreshed its package lists. Left out when it is not known.
   */
  pendingUpdates?: number;
};

/**
 * A service Proxmox keeps available (high availability).
 *
 * @public
 */
export type ProxmoxHaService = {
  /** For example `vm:100` or `ct:201`. */
  id: string;
  /** As Proxmox names it: `started`, `stopped`, `error`, `fence`, … */
  state: string;
  node?: string;
};

/**
 * One of the health checks Ceph reports.
 *
 * @public
 */
export type ProxmoxCephCheck = {
  /** For example `OSD_DOWN`. */
  name: string;
  /** `HEALTH_WARN` or `HEALTH_ERR`. */
  severity: string;
  summary?: string;
};

/**
 * A part of the health of an instance that could not be read.
 *
 * @public
 */
export type ProxmoxInstanceHealthWarning = {
  part: 'quorum' | 'ha' | 'ceph' | 'updates';
  message: string;
};

/**
 * The health of a Proxmox instance: quorum and nodes, high availability,
 * Ceph and pending updates.
 *
 * @public
 */
export type ProxmoxInstanceHealth = {
  /**
   * `critical` without quorum, with a Ceph error or an HA service in an
   * error or fence state; `warning` with a node not online, a Ceph warning or
   * an HA service in recovery. Pending updates do not count.
   */
  level: ProxmoxHealthLevel;
  /** Left out for a standalone node. */
  cluster?: {
    name?: string;
    /** Left out when Proxmox could not be asked. */
    quorate?: boolean;
  };
  nodes: ProxmoxInstanceHealthNode[];
  /** Left out when it could not be read; without services it is not used. */
  ha?: {
    /** The node that manages the services. */
    manager?: string;
    services: ProxmoxHaService[];
  };
  /** Left out when the instance does not run Ceph. */
  ceph?: {
    /** `HEALTH_OK`, `HEALTH_WARN` or `HEALTH_ERR`. */
    status: string;
    checks: ProxmoxCephCheck[];
  };
  /** The parts that could not be read, and why. */
  warnings: ProxmoxInstanceHealthWarning[];
};

/**
 * What a finding of the report says:
 *
 * - `no-entity`: no catalog entity refers to the guest.
 * - `missing-target`: the Proxmox annotations of an entity name something
 *   that does not exist.
 * - `stopped-with-disk`: the guest is stopped and has disk space allocated.
 * - `oversized`: the guest ran all week and used little of what it has.
 * - `no-backup-job`: no backup job covers the guest.
 * - `stale-backup`: the newest good backup of the guest is more than eight
 *   days old, or it has none.
 *
 * @public
 */
export type ProxmoxReportFindingKind =
  | 'no-entity'
  | 'missing-target'
  | 'stopped-with-disk'
  | 'oversized'
  | 'no-backup-job'
  | 'stale-backup';

/**
 * The kinds of findings, in the order the report lists them.
 *
 * @public
 */
export const PROXMOX_REPORT_FINDING_KINDS: readonly ProxmoxReportFindingKind[] =
  [
    'no-entity',
    'missing-target',
    'stopped-with-disk',
    'oversized',
    'no-backup-job',
    'stale-backup',
  ];

/**
 * A finding of the report: a guest, or an entity, that deserves a look.
 *
 * @public
 */
export type ProxmoxReportFinding = {
  kind: ProxmoxReportFindingKind;
  /** The finding in a sentence. */
  message: string;
  /**
   * Title and host of the instance the finding is about. Left out for an
   * entity that names an instance that is not configured.
   */
  connectionTitle?: string;
  instance?: string;
  /** The guest the finding is about; every kind but `missing-target`. */
  guest?: {
    type: 'vm' | 'container';
    vmid: number;
    name?: string;
    node: string;
    status: string;
    pool?: string;
    tags: string[];
  };
  /** The entity the finding is about; `missing-target` only. */
  entityRef?: string;
  /** Allocated disk space in bytes; `stopped-with-disk` only. */
  diskSize?: number;
  /** What the guest uses too little of; `oversized` only. */
  oversized?: Array<'cpu' | 'memory'>;
  /** Number of assigned CPUs; `oversized` only. */
  cpus?: number;
  /** Average CPU usage of the week, 0 to 1; `oversized` only. */
  cpu?: number;
  /** Average memory usage of the week, in bytes; `oversized` only. */
  memory?: ProxmoxUsage;
  /**
   * When the newest good backup was made, in seconds since the epoch;
   * `stale-backup` only, and left out when the guest has no backup.
   */
  lastBackup?: number;
};

/**
 * Where Proxmox and the catalog have drifted apart, and which guests hold
 * resources they do not use.
 *
 * @public
 */
export type ProxmoxReport = {
  /** When the report was made, as an ISO 8601 timestamp. */
  generatedAt: string;
  findings: ProxmoxReportFinding[];
  /** What could not be checked, and why. */
  warnings: string[];
  /**
   * Set when the permission of the caller covers only some resources, and
   * the report is about those.
   */
  limited?: boolean;
};

/**
 * What a node, or all nodes of an instance, have, and what is promised to
 * their guests. Templates do not count.
 *
 * @public
 */
export type ProxmoxCapacityFigures = {
  /** Number of CPUs. */
  cpus?: number;
  /** Current CPU usage as a fraction, 0 to 1. */
  cpu?: number;
  /** Memory that is in use right now, and all there is. */
  memory?: ProxmoxUsage;
  /** Number of guests, and of those that run. */
  guests: number;
  runningGuests: number;
  /** CPUs and memory, in bytes, of the guests that run. */
  assignedCpus: number;
  assignedMemory: number;
  /** CPUs and memory, in bytes, of all guests, running or not. */
  configuredCpus: number;
  configuredMemory: number;
};

/**
 * The capacity of a node.
 *
 * @public
 */
export type ProxmoxCapacityNode = ProxmoxCapacityFigures & {
  connectionTitle: string;
  /** Host and port of the instance the node belongs to. */
  instance: string;
  node: string;
  /** Status as Proxmox reports it: `online`, `offline` or `unknown`. */
  status: string;
};

/**
 * The capacity of all nodes of an instance taken together.
 *
 * @public
 */
export type ProxmoxCapacityInstance = ProxmoxCapacityFigures & {
  connectionTitle: string;
  /** Host and port of the instance. */
  instance: string;
  nodeCount: number;
};

/**
 * A storage, how fast it fills up and when it is full at that rate.
 *
 * @public
 */
export type ProxmoxCapacityStorage = {
  connectionTitle: string;
  /** Host and port of the instance the storage belongs to. */
  instance: string;
  storage: string;
  /** The nodes that have the storage; several for a shared one. */
  nodes: string[];
  shared: boolean;
  /** The kind of storage, for example `dir`, `lvmthin`, `zfspool`, `nfs`. */
  type?: string;
  usage: ProxmoxUsage;
  /**
   * How much the usage grew per day over the last month, in bytes; negative
   * when it went down. Left out when too little is recorded.
   */
  growthPerDay?: number;
  /**
   * When the storage is full at that rate, in seconds since the epoch. Left
   * out when it does not grow.
   */
  fullAt?: number;
};

/**
 * How much of the Proxmox instances is promised to guests, and when their
 * storages run full.
 *
 * @public
 */
export type ProxmoxCapacity = {
  /** When the figures were read, as an ISO 8601 timestamp. */
  generatedAt: string;
  instances: ProxmoxCapacityInstance[];
  nodes: ProxmoxCapacityNode[];
  storages: ProxmoxCapacityStorage[];
  /** What could not be read, and why. */
  warnings: string[];
  /**
   * Set when the permission of the caller covers only some resources, and
   * the lists are limited to those.
   */
  limited?: boolean;
};

/**
 * What there is to know about a node before it is patched and rebooted.
 * What Proxmox would not say is left out.
 *
 * @public
 */
export type ProxmoxMaintenanceNode = {
  connectionTitle: string;
  /** Host and port of the instance the node belongs to. */
  instance: string;
  node: string;
  /** Status as Proxmox reports it: `online`, `offline` or `unknown`. */
  status: string;
  /** Proxmox VE version of the node, for example `8.4.1`. */
  version?: string;
  /** Uptime in seconds. */
  uptime?: number;
  /** The kernel the node runs, for example `6.8.12-4-pve`. */
  runningKernel?: string;
  /**
   * The newest installed kernel, when it is newer than the one the node
   * runs: the node waits for a reboot.
   */
  newerKernel?: string;
  /**
   * How many package updates are pending, as of the last time the node
   * refreshed its package lists.
   */
  pendingUpdates?: number;
  /** Number of guests on the node, templates excepted, and of those that run. */
  guests: number;
  runningGuests: number;
};

/**
 * The nodes of the Proxmox instances, and what is pending on them.
 *
 * @public
 */
export type ProxmoxMaintenance = {
  /** When the figures were read, as an ISO 8601 timestamp. */
  generatedAt: string;
  nodes: ProxmoxMaintenanceNode[];
  /** What could not be read, and why. */
  warnings: string[];
  /**
   * Set when the permission of the caller covers only some resources, and
   * the list is limited to those.
   */
  limited?: boolean;
};

/**
 * A Proxmox instance, or one storage of it, that could not be read for a
 * list, and why.
 *
 * @public
 */
export type ProxmoxUnavailable = {
  connectionTitle: string;
  /** Host and port of the instance. */
  instance: string;
  /** The storage that could not be read; left out when it is the instance. */
  storage?: string;
  error: { name: string; message: string };
};

/**
 * A resource pool of a Proxmox instance.
 *
 * @public
 */
export type ProxmoxInventoryPool = {
  connectionTitle: string;
  /** Host and port of the instance the pool belongs to. */
  instance: string;
  /** The id of the pool. */
  pool: string;
  comment?: string;
};

/**
 * The resource pools of all configured Proxmox connections.
 *
 * @public
 */
export type ProxmoxPoolList = {
  pools: ProxmoxInventoryPool[];
  /** The instances whose pools could not be read. */
  unavailable: ProxmoxUnavailable[];
  /**
   * Set when the permission of the caller covers only some resources, and
   * the list is limited to those.
   */
  limited?: boolean;
};

/**
 * A container template on a storage, which a container can be created from.
 *
 * @public
 */
export type ProxmoxOsTemplate = {
  connectionTitle: string;
  /** Host and port of the instance the storage belongs to. */
  instance: string;
  /** Name of the storage that holds the template. */
  storage: string;
  /** The nodes that have the storage; several for a shared one. */
  nodes: string[];
  /**
   * The volume id, for example
   * `local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst`: what creating a
   * container takes as its template.
   */
  volid: string;
  /** The file name of the template. */
  name: string;
  /** Size in bytes, as far as Proxmox reports it. */
  size?: number;
};

/**
 * The container templates of all configured Proxmox connections.
 *
 * @public
 */
export type ProxmoxOsTemplateList = {
  templates: ProxmoxOsTemplate[];
  /** The instances and storages that could not be read. */
  unavailable: ProxmoxUnavailable[];
  /**
   * Set when the permission of the caller covers only some resources, and
   * the list is limited to those.
   */
  limited?: boolean;
};
