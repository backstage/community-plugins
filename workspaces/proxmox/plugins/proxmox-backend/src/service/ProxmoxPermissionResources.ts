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

import { LoggerService } from '@backstage/backend-plugin-api';
import { NotFoundError } from '@backstage/errors';
import {
  parseProxmoxResourceRef,
  ProxmoxInventory,
} from '@backstage-community/plugin-proxmox-common';
import {
  connectionHost,
  ProxmoxPermissionResource,
  proxmoxPermissionRules,
} from '@backstage-community/plugin-proxmox-node';
import { PermissionRuleset } from '@backstage/plugin-permission-node';
import {
  ConnectedProxmox,
  guestSummary,
  isGuest,
  ProxmoxDetailsService,
  ProxmoxResource,
} from './ProxmoxDetailsService';
import { ProxmoxGuestGroupTarget } from './resolveTarget';

/** An instance, node or guest, as a route or a resource reference names it. */
export type ProxmoxResourceAddress =
  | { kind: 'instance'; instance?: string }
  | { kind: 'node'; instance?: string; node: string }
  | { kind: 'guest'; instance?: string; vmid: number };

/** The rules of the plugin itself, for where there is no registry. */
export const defaultPermissionRuleset: PermissionRuleset<ProxmoxPermissionResource> =
  {
    getRuleByName(name) {
      const rule = Object.values(proxmoxPermissionRules).find(
        candidate => candidate.name === name,
      );
      if (!rule) {
        throw new Error(`There is no Proxmox permission rule "${name}"`);
      }
      return rule as ReturnType<
        PermissionRuleset<ProxmoxPermissionResource>['getRuleByName']
      >;
    },
  };

/**
 * The inventory without what the caller may not see, marked as limited. The
 * figures of an instance stay those of the whole instance.
 */
export function filterInventory(
  inventory: ProxmoxInventory,
  allows: (resource: ProxmoxPermissionResource) => boolean,
): ProxmoxInventory {
  return {
    ...inventory,
    limited: true,
    instances: inventory.instances.filter(({ instance }) =>
      allows({ kind: 'instance', instance, tags: [] }),
    ),
    nodes: inventory.nodes.filter(({ instance, node }) =>
      allows({ kind: 'node', instance, node, tags: [] }),
    ),
    storages: inventory.storages.filter(({ instance, storage }) =>
      allows({ kind: 'storage', instance, storage, tags: [] }),
    ),
    guests: inventory.guests.filter(({ instance, node, vmid, pool, tags }) =>
      allows({
        kind: 'guest',
        instance,
        node,
        vmid,
        tags,
        ...(pool ? { pool } : {}),
      }),
    ),
  };
}

/**
 * Finds what the permission rules need to know about a single instance,
 * node or guest. Only a guest is read from Proxmox, for its pool and tags.
 */
export class ProxmoxPermissionResources {
  constructor(
    private readonly options: {
      details: ProxmoxDetailsService;
      logger: LoggerService;
    },
  ) {}

  /**
   * @returns nothing for a guest that does not exist and, unless the address
   * comes from the annotations of an entity, for an instance that is not
   * configured
   */
  async find(
    address: ProxmoxResourceAddress,
    options?: { fromAnnotations?: boolean },
  ): Promise<ProxmoxPermissionResource | undefined> {
    let connected: ConnectedProxmox;
    try {
      connected = await this.options.details.connect(address.instance, options);
    } catch (error) {
      if (!options?.fromAnnotations && error instanceof NotFoundError) {
        return undefined;
      }
      throw error;
    }
    return this.resourceOf(connected, address, new Map());
  }

  /**
   * The guests that belong to a group of guests right now, for a permission
   * that is decided for every member.
   */
  async findGroup(
    target: { instance?: string } & ProxmoxGuestGroupTarget,
    options?: { fromAnnotations?: boolean },
  ): Promise<ProxmoxPermissionResource[]> {
    const connected = await this.options.details.connect(
      target.instance,
      options,
    );
    const instance = connectionHost(connected.connection);
    const { guests } = await this.options.details.groupMembers(
      connected,
      target,
    );
    return guests.map(({ node, vmid, pool, tags }) => ({
      kind: 'guest' as const,
      instance,
      node,
      vmid,
      tags,
      ...(pool ? { pool } : {}),
    }));
  }

  /**
   * Answers the permission framework, which asks by resource reference. What
   * cannot be found or read is nothing, which the framework takes as a deny.
   */
  async findByRefs(
    refs: string[],
  ): Promise<Array<ProxmoxPermissionResource | undefined>> {
    // The guests of an instance are read once, however many are asked for.
    const guests = new Map<string, Promise<ProxmoxResource[]>>();
    return Promise.all(
      refs.map(async ref => {
        const address = parseProxmoxResourceRef(ref);
        if (!address) {
          return undefined;
        }
        try {
          const connected = await this.options.details.connect(
            address.instance,
          );
          return await this.resourceOf(connected, address, guests);
        } catch (error) {
          if (!(error instanceof NotFoundError)) {
            this.options.logger.warn(
              `Could not read the Proxmox resource "${ref}" for a permission check: ${error}`,
            );
          }
          return undefined;
        }
      }),
    );
  }

  private async resourceOf(
    { connection, client }: ConnectedProxmox,
    address: ProxmoxResourceAddress,
    guests: Map<string, Promise<ProxmoxResource[]>>,
  ): Promise<ProxmoxPermissionResource | undefined> {
    const instance = connectionHost(connection);
    if (address.kind === 'instance') {
      return { kind: 'instance', instance, tags: [] };
    }
    if (address.kind === 'node') {
      return { kind: 'node', instance, node: address.node, tags: [] };
    }

    let list = guests.get(instance);
    if (!list) {
      list = client
        .get<ProxmoxResource[]>('/cluster/resources', { type: 'vm' })
        .then(resources => resources ?? []);
      guests.set(instance, list);
    }
    const resource = (await list).find(
      candidate => isGuest(candidate) && candidate.vmid === address.vmid,
    );
    if (!resource) {
      return undefined;
    }
    const { node, vmid, pool, tags } = guestSummary(resource);
    return {
      kind: 'guest',
      instance,
      node,
      vmid,
      tags,
      ...(pool ? { pool } : {}),
    };
  }
}
