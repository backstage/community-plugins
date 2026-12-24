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
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import {
  ProxmoxInventory,
  ProxmoxMaintenance,
  ProxmoxMaintenanceNode,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';
import { ProxmoxInventoryService } from './ProxmoxInventoryService';

/** Nodes are asked this many at a time. */
const NODE_CONCURRENCY = 6;

type NodeStatus = {
  pveversion?: string;
  uptime?: number;
  kversion?: string;
  'current-kernel'?: { release?: string };
};

type PackageVersion = {
  Package?: string;
  CurrentState?: string;
  RunningKernel?: string;
};

const isNotAllowed = (error: unknown) =>
  (error as Error | undefined)?.name === 'NotAllowedError';

/** What Proxmox itself said about a failed request, without the wrapping. */
function reason(error: unknown): string {
  return String((error as Error | undefined)?.message ?? error)
    .split(/\(HTTP \d+\): /)
    .pop()!
    .trim();
}

/** The numbers of a kernel release, for comparing: `6.8.12-4-pve`. */
const numbers = (release: string) => (release.match(/\d+/g) ?? []).map(Number);

/** Whether the kernel release `a` is newer than `b`. */
export function isNewerKernel(a: string, b: string): boolean {
  const left = numbers(a);
  const right = numbers(b);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) {
      return difference > 0;
    }
  }
  return false;
}

/**
 * The newest kernel among the installed packages, by the release in the
 * name of the package: `proxmox-kernel-6.8.12-9-pve-signed`, or
 * `pve-kernel-5.15.158-2-pve` on older versions.
 */
export function newestInstalledKernel(
  packages: PackageVersion[] | null | undefined,
): string | undefined {
  let newest: string | undefined;
  for (const entry of Array.isArray(packages) ? packages : []) {
    const release = entry?.Package?.match(
      /^(?:proxmox|pve)-kernel-(\d+\.\d+\.\d+-\d+-pve)(?:-signed)?$/,
    )?.[1];
    if (
      release &&
      entry.CurrentState === 'Installed' &&
      (!newest || isNewerKernel(release, newest))
    ) {
      newest = release;
    }
  }
  return newest;
}

/** The release of the running kernel, as the status of a node tells it. */
export function runningKernelOf(status: NodeStatus | null | undefined) {
  return (
    status?.['current-kernel']?.release ??
    status?.kversion?.match(/^Linux (\S+)/)?.[1]
  );
}

/**
 * Says what is pending on the nodes: package updates, and a reboot into a
 * kernel that is installed and not running. Only issues read requests and
 * keeps nothing.
 */
export class ProxmoxMaintenanceService {
  constructor(
    private readonly options: {
      inventory: ProxmoxInventoryService;
      details: ProxmoxDetailsService;
      logger: LoggerService;
      now?: () => Date;
    },
  ) {}

  /**
   * Reads the maintenance view. With a `filter`, the caller sees a part
   * of the inventory only, and the nodes of that part are listed.
   */
  async getMaintenance(
    credentials: BackstageCredentials,
    options?: { filter?: (inventory: ProxmoxInventory) => ProxmoxInventory },
  ): Promise<ProxmoxMaintenance> {
    const everything = await this.options.inventory.getInventory(credentials);
    const inventory = options?.filter?.(everything) ?? everything;
    const warnings: string[] = [];

    for (const instance of inventory.instances) {
      if (instance.error) {
        warnings.push(
          `Proxmox instance "${instance.connectionTitle}" could not be read and is not part of the list: ${instance.error.message}`,
        );
      }
    }

    const nodes: ProxmoxMaintenanceNode[] = inventory.nodes.map(node => {
      const guests = everything.guests.filter(
        guest =>
          guest.instance === node.instance &&
          guest.node === node.node &&
          !guest.template,
      );
      return {
        connectionTitle: node.connectionTitle,
        instance: node.instance,
        node: node.node,
        status: node.status,
        ...(node.uptime === undefined ? {} : { uptime: node.uptime }),
        guests: guests.length,
        runningGuests: guests.filter(guest => guest.status === 'running')
          .length,
      };
    });

    // Every node refuses alike, so a refusal is said once per kind.
    const refused = new Set<string>();
    const queue = nodes.filter(node => node.status !== 'offline');
    const worker = async () => {
      for (let node = queue.shift(); node; node = queue.shift()) {
        await this.read(node, refused, warnings);
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(NODE_CONCURRENCY, queue.length) }, worker),
    );
    if (refused.has('status')) {
      warnings.push(
        'The Proxmox connection is not permitted to read the status of every node, so versions and kernels are missing; it needs the privilege Sys.Audit.',
      );
    }
    if (refused.has('versions')) {
      warnings.push(
        'The Proxmox connection is not permitted to read the installed packages of every node, so a pending reboot is not recognised; it needs the privilege Sys.Audit.',
      );
    }
    if (refused.has('updates')) {
      warnings.push(
        'The Proxmox connection is not permitted to read the pending updates of every node; Proxmox VE asks for the privilege Sys.Modify for that.',
      );
    }

    return {
      generatedAt: (this.options.now?.() ?? new Date()).toISOString(),
      nodes,
      warnings,
      ...(inventory.limited ? { limited: true } : {}),
    };
  }

  /** Fills in what one node says about itself; each read on its own. */
  private async read(
    node: ProxmoxMaintenanceNode,
    refused: Set<string>,
    warnings: string[],
  ): Promise<void> {
    const failed = (kind: string, what: string) => (error: unknown) => {
      if (isNotAllowed(error)) {
        refused.add(kind);
      } else {
        warnings.push(
          `${what} of the node ${node.node} on "${
            node.connectionTitle
          }" could not be read: ${reason(error)}`,
        );
      }
      return undefined;
    };

    let client: Awaited<ReturnType<ProxmoxDetailsService['connect']>>['client'];
    try {
      ({ client } = await this.options.details.connect(node.instance));
    } catch (error) {
      this.options.logger.debug(
        `Could not connect to Proxmox instance "${node.instance}": ${error}`,
      );
      return;
    }
    const base = `/nodes/${encodeURIComponent(node.node)}`;
    const [status, versions, updates] = await Promise.all([
      client
        .get<NodeStatus>(`${base}/status`)
        .catch(failed('status', 'The status')),
      client
        .get<PackageVersion[]>(`${base}/apt/versions`)
        .catch(failed('versions', 'The installed packages')),
      client
        .get<unknown[]>(`${base}/apt/update`)
        .catch(failed('updates', 'The pending updates')),
    ]);

    const version = status?.pveversion?.split('/')[1];
    if (version) {
      node.version = version;
    }
    if (typeof status?.uptime === 'number') {
      node.uptime = status.uptime;
    }
    const running =
      runningKernelOf(status) ??
      (Array.isArray(versions)
        ? versions.find(entry => entry?.RunningKernel)?.RunningKernel
        : undefined);
    if (running) {
      node.runningKernel = running;
    }
    const newest = newestInstalledKernel(versions);
    if (running && newest && isNewerKernel(newest, running)) {
      node.newerKernel = newest;
    }
    if (Array.isArray(updates)) {
      node.pendingUpdates = updates.length;
    }
  }
}
