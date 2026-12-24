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
  ProxmoxCapacity,
  ProxmoxCapacityFigures,
  ProxmoxCapacityStorage,
  ProxmoxInventory,
  ProxmoxInventoryGuest,
} from '@backstage-community/plugin-proxmox-common';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';
import { ProxmoxInventoryService } from './ProxmoxInventoryService';
import { ProxmoxRrdRow, rrdQuery } from './ProxmoxUsageHistoryService';

const DAY_SECONDS = 24 * 60 * 60;

/** Storage histories are read this many at a time. */
const HISTORY_CONCURRENCY = 6;
/** A trend needs this many recorded points, over this long. */
const MIN_POINTS = 10;
const MIN_SPAN_SECONDS = 3 * DAY_SECONDS;

function sumUp(guests: ProxmoxInventoryGuest[]) {
  const figures = {
    guests: 0,
    runningGuests: 0,
    assignedCpus: 0,
    assignedMemory: 0,
    configuredCpus: 0,
    configuredMemory: 0,
  };
  for (const guest of guests) {
    if (guest.template) {
      continue;
    }
    const cpus = guest.cpus ?? 0;
    const memory = guest.memory?.total ?? 0;
    figures.guests += 1;
    figures.configuredCpus += cpus;
    figures.configuredMemory += memory;
    if (guest.status === 'running') {
      figures.runningGuests += 1;
      figures.assignedCpus += cpus;
      figures.assignedMemory += memory;
    }
  }
  return figures;
}

/**
 * How much the recorded usage grew per second: the slope of the line that
 * fits the points best. Nothing when too little is recorded to tell.
 */
export function growthPerSecond(
  rows: ProxmoxRrdRow[] | null | undefined,
): number | undefined {
  const points = (rows ?? [])
    .map(row => [row?.time, row?.used] as [unknown, unknown])
    .filter(
      (point): point is [number, number] =>
        typeof point[0] === 'number' &&
        typeof point[1] === 'number' &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1]),
    );
  if (points.length < MIN_POINTS) {
    return undefined;
  }
  const times = points.map(([time]) => time);
  if (Math.max(...times) - Math.min(...times) < MIN_SPAN_SECONDS) {
    return undefined;
  }
  const meanTime = times.reduce((sum, time) => sum + time, 0) / points.length;
  const meanUsed =
    points.reduce((sum, [, used]) => sum + used, 0) / points.length;
  let covariance = 0;
  let variance = 0;
  for (const [time, used] of points) {
    covariance += (time - meanTime) * (used - meanUsed);
    variance += (time - meanTime) ** 2;
  }
  return variance > 0 ? covariance / variance : undefined;
}

/**
 * Says how much of each node and instance is promised to guests, and when
 * the storages run full at the rate of the last month. Only issues read
 * requests and keeps nothing.
 */
export class ProxmoxCapacityService {
  constructor(
    private readonly options: {
      inventory: ProxmoxInventoryService;
      details: ProxmoxDetailsService;
      logger: LoggerService;
      now?: () => Date;
    },
  ) {}

  /**
   * Reads the capacity. With a `filter`, the caller sees a part of the
   * inventory only: the instances, nodes and storages of that part are
   * listed, each with the figures of all its guests.
   */
  async getCapacity(
    credentials: BackstageCredentials,
    options?: { filter?: (inventory: ProxmoxInventory) => ProxmoxInventory },
  ): Promise<ProxmoxCapacity> {
    const everything = await this.options.inventory.getInventory(credentials);
    const inventory = options?.filter?.(everything) ?? everything;
    const now = this.options.now?.() ?? new Date();
    const warnings: string[] = [];

    for (const instance of inventory.instances) {
      if (instance.error) {
        warnings.push(
          `Proxmox instance "${instance.connectionTitle}" could not be read and is not part of the figures: ${instance.error.message}`,
        );
      }
    }

    const nodes = inventory.nodes.map(node => ({
      connectionTitle: node.connectionTitle,
      instance: node.instance,
      node: node.node,
      status: node.status,
      ...(node.cpus === undefined ? {} : { cpus: node.cpus }),
      ...(node.cpu === undefined ? {} : { cpu: node.cpu }),
      ...(node.memory ? { memory: node.memory } : {}),
      ...sumUp(
        everything.guests.filter(
          guest => guest.instance === node.instance && guest.node === node.node,
        ),
      ),
    }));

    const instances = inventory.instances
      .filter(instance => !instance.error)
      .map(instance => {
        // All nodes of the instance, also those the caller may not see.
        const own = everything.nodes.filter(
          node => node.instance === instance.instance,
        );
        const figures: ProxmoxCapacityFigures = sumUp(
          everything.guests.filter(
            guest => guest.instance === instance.instance,
          ),
        );
        return {
          connectionTitle: instance.connectionTitle,
          instance: instance.instance,
          nodeCount: own.length,
          ...(instance.cpus === undefined ? {} : { cpus: instance.cpus }),
          ...(instance.cpu === undefined ? {} : { cpu: instance.cpu }),
          ...(instance.memory ? { memory: instance.memory } : {}),
          ...figures,
        };
      });

    const storages: ProxmoxCapacityStorage[] = inventory.storages
      .filter(storage => storage.usage && storage.usage.total > 0)
      .map(storage => ({
        connectionTitle: storage.connectionTitle,
        instance: storage.instance,
        storage: storage.storage,
        nodes: storage.nodes,
        shared: storage.shared,
        ...(storage.type ? { type: storage.type } : {}),
        usage: storage.usage!,
      }));

    const unread = await this.forecast(
      storages,
      everything.nodes
        // A token that may not audit a node sees no status of it.
        .filter(node => node.status !== 'offline')
        .map(node => `${node.instance}/${node.node}`),
      Math.floor(now.getTime() / 1000),
    );
    if (unread > 0) {
      warnings.push(
        `The usage history of ${unread} storage${
          unread > 1 ? 's' : ''
        } could not be read; ${
          unread > 1 ? 'they have' : 'it has'
        } no forecast.`,
      );
    }

    return {
      generatedAt: now.toISOString(),
      instances,
      nodes,
      storages,
      warnings,
      ...(inventory.limited ? { limited: true } : {}),
    };
  }

  /**
   * Adds the growth and the day it is full to every storage that has a
   * node to ask. Answers how many histories could not be read.
   */
  private async forecast(
    storages: ProxmoxCapacityStorage[],
    reachableNodes: string[],
    now: number,
  ): Promise<number> {
    let unread = 0;
    const queue = [...storages];

    const read = async (storage: ProxmoxCapacityStorage) => {
      // A shared storage is asked once, through a node that is not down.
      const node = storage.nodes.find(name =>
        reachableNodes.includes(`${storage.instance}/${name}`),
      );
      if (!node) {
        return;
      }
      const { client } = await this.options.details.connect(storage.instance);
      const growth = growthPerSecond(
        await client.get<ProxmoxRrdRow[]>(
          `/nodes/${encodeURIComponent(node)}/storage/${encodeURIComponent(
            storage.storage,
          )}/rrddata`,
          rrdQuery('month'),
        ),
      );
      if (growth === undefined) {
        return;
      }
      storage.growthPerDay = Math.round(growth * DAY_SECONDS);
      const free = storage.usage.total - storage.usage.used;
      if (storage.growthPerDay > 0) {
        storage.fullAt = now + Math.max(0, Math.round(free / growth));
      }
    };

    const worker = async () => {
      for (let storage = queue.shift(); storage; storage = queue.shift()) {
        try {
          await read(storage);
        } catch (error) {
          unread += 1;
          this.options.logger.debug(
            `Could not read the usage history of Proxmox storage "${storage.storage}" on "${storage.connectionTitle}": ${error}`,
          );
        }
      }
    };
    await Promise.all(
      Array.from(
        { length: Math.min(HISTORY_CONCURRENCY, queue.length) },
        worker,
      ),
    );
    return unread;
  }
}
