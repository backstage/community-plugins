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
  ProxmoxInventory,
  ProxmoxInventoryGuest,
  ProxmoxInventoryNode,
  ProxmoxUsage,
} from '@backstage-community/plugin-proxmox-common';

/** How many of something are in the wanted state. */
export type Ratio = { count: number; total: number };

/** The inventory in a few figures. */
export type InventorySummary = {
  /** Instances that could be read. */
  instances: Ratio;
  /** Nodes that are online. */
  nodes: Ratio;
  /** Virtual machines that run; templates are not counted. */
  vms: Ratio;
  /** Containers that run; templates are not counted. */
  containers: Ratio;
  /** The guests the user's teams own that run; templates are not counted. */
  mine: Ratio;
  /** Left out when no node reports its CPU. */
  cpu?: { fraction: number; cpus: number };
  /** Left out when no node reports its memory. */
  memory?: ProxmoxUsage;
  /** Left out when no storage reports its size. */
  storage?: ProxmoxUsage;
};

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Adds up usages; nothing to add up is not the same as nothing used. */
function sumUsage(
  usages: Array<ProxmoxUsage | undefined>,
): ProxmoxUsage | undefined {
  const known = usages.filter(
    (usage): usage is ProxmoxUsage =>
      Boolean(usage) && isNumber(usage!.used) && isNumber(usage!.total),
  );
  if (known.length === 0) {
    return undefined;
  }
  return {
    used: known.reduce((sum, usage) => sum + usage.used, 0),
    total: known.reduce((sum, usage) => sum + usage.total, 0),
  };
}

function running(guests: ProxmoxInventoryGuest[]): Ratio {
  return {
    count: guests.filter(guest => guest.status === 'running').length,
    total: guests.length,
  };
}

/** Sums up what the inventory lists. */
export function summarize(
  inventory: ProxmoxInventory,
  ownership: string[] = [],
): InventorySummary {
  const guests = inventory.guests.filter(guest => !guest.template);
  const measured = inventory.nodes.filter(
    node => isNumber(node.cpu) && isNumber(node.cpus) && node.cpus! > 0,
  );
  const cpus = measured.reduce((sum, node) => sum + node.cpus!, 0);
  return {
    instances: {
      count: inventory.instances.filter(instance => !instance.error).length,
      total: inventory.instances.length,
    },
    nodes: {
      count: inventory.nodes.filter(node => node.status === 'online').length,
      total: inventory.nodes.length,
    },
    vms: running(guests.filter(guest => guest.type === 'vm')),
    containers: running(guests.filter(guest => guest.type === 'container')),
    mine: running(
      guests.filter(guest =>
        (guest.ownerRefs ?? []).some(owner => ownership.includes(owner)),
      ),
    ),
    cpu:
      cpus > 0
        ? {
            fraction:
              measured.reduce((sum, node) => sum + node.cpu! * node.cpus!, 0) /
              cpus,
            cpus,
          }
        : undefined,
    memory: sumUsage(inventory.nodes.map(node => node.memory)),
    // The inventory lists a shared storage once per instance.
    storage: sumUsage((inventory.storages ?? []).map(storage => storage.usage)),
  };
}

/** What a guest uses right now, in cores or in bytes. */
function consumption(
  guest: ProxmoxInventoryGuest,
  by: 'cpu' | 'memory',
): number | undefined {
  if (by === 'memory') {
    return isNumber(guest.memory?.used) ? guest.memory!.used : undefined;
  }
  return isNumber(guest.cpu) ? guest.cpu * (guest.cpus ?? 1) : undefined;
}

/**
 * The running guests that use the most CPU, in cores, or memory, in bytes:
 * who loads the nodes, whatever their size. Guests that report nothing or
 * use nothing are left out.
 */
export function topConsumers(
  guests: ProxmoxInventoryGuest[],
  by: 'cpu' | 'memory',
  limit: number = 5,
): ProxmoxInventoryGuest[] {
  return guests
    .filter(guest => guest.status === 'running' && !guest.template)
    .map(guest => ({ guest, used: consumption(guest, by) ?? 0 }))
    .filter(({ used }) => used > 0)
    .sort(
      (a, b) =>
        b.used - a.used ||
        a.guest.instance.localeCompare(b.guest.instance) ||
        a.guest.vmid - b.guest.vmid,
    )
    .slice(0, limit)
    .map(({ guest }) => guest);
}

/** How many of the guests of a node run; templates are not counted. */
export function guestsOfNode(
  guests: ProxmoxInventoryGuest[],
  node: Pick<ProxmoxInventoryNode, 'instance' | 'node'>,
): Ratio {
  return running(
    guests.filter(
      guest =>
        !guest.template &&
        guest.instance === node.instance &&
        guest.node === node.node,
    ),
  );
}

/** The nodes that need a look first, then by instance and name. */
export function sortNodes(
  nodes: ProxmoxInventoryNode[],
): ProxmoxInventoryNode[] {
  return [...nodes].sort(
    (a, b) =>
      Number(a.status === 'online') - Number(b.status === 'online') ||
      a.connectionTitle.localeCompare(b.connectionTitle) ||
      a.node.localeCompare(b.node),
  );
}
