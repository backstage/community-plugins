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

import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { ProxmoxGuestGroupSelector } from '@backstage-community/plugin-proxmox-common';
import {
  GroupCandidate,
  isGroupMember,
  resolveProxmoxTarget,
} from './resolveTarget';

/** A configured connection, as far as matching entities to it is concerned. */
export type ProxmoxInstanceIdentity = {
  title: string;
  /** Host and port, for example `pve.example.com:8006`. */
  host: string;
};

/** Looks up the catalog entities that refer to a Proxmox object. */
export type ProxmoxEntityLinks = {
  forInstance(host: string): string[];
  forNode(host: string, node: string): string[];
  /** The entities that name the guest, or whose group includes it. */
  forGuest(host: string, guest: GroupCandidate): string[];
};

/** Links for when the catalog could not be asked. */
export const NO_ENTITY_LINKS: ProxmoxEntityLinks = {
  forInstance: () => [],
  forNode: () => [],
  forGuest: () => [],
};

/**
 * Indexes entities by the Proxmox object their annotations refer to, with the
 * rules of the entity views: a guest id wins over a node, and an entity that
 * names no instance belongs to the only connection, or to none when there
 * are several.
 */
export function indexEntityLinks(
  entities: Entity[],
  instances: ProxmoxInstanceIdentity[],
): ProxmoxEntityLinks {
  const index = new Map<string, string[]>();
  const groups = new Map<
    string,
    Array<{ selector: ProxmoxGuestGroupSelector; ref: string }>
  >();

  const hostOf = (instance: string | undefined): string | undefined => {
    if (!instance) {
      return instances.length === 1 ? instances[0].host : undefined;
    }
    const wanted = instance.toLocaleLowerCase('en-US');
    return instances.find(
      candidate =>
        candidate.host.toLocaleLowerCase('en-US') === wanted ||
        candidate.title.toLocaleLowerCase('en-US') === wanted,
    )?.host;
  };

  for (const entity of entities) {
    let target;
    try {
      target = resolveProxmoxTarget(entity.metadata.annotations);
    } catch {
      // No annotations, or an invalid guest id: the entity refers to nothing.
      continue;
    }
    const host = hostOf(target.instance);
    if (!host) {
      continue;
    }

    if (target.kind === 'guests') {
      groups.set(host, [
        ...(groups.get(host) ?? []),
        { selector: target, ref: stringifyEntityRef(entity) },
      ]);
      continue;
    }

    let key = `${host}|instance`;
    if (target.kind === 'guest') {
      key = `${host}|guest|${target.vmid}`;
    } else if (target.kind === 'node') {
      key = `${host}|node|${target.node}`;
    }
    const refs = index.get(key) ?? [];
    refs.push(stringifyEntityRef(entity));
    index.set(key, refs);
  }

  const get = (key: string) => [...(index.get(key) ?? [])].sort();
  return {
    forInstance: host => get(`${host}|instance`),
    forNode: (host, node) => get(`${host}|node|${node}`),
    forGuest: (host, guest) =>
      [
        ...get(`${host}|guest|${guest.vmid}`),
        ...(groups.get(host) ?? [])
          .filter(group => isGroupMember(group.selector, guest))
          .map(group => group.ref),
      ].sort(),
  };
}
