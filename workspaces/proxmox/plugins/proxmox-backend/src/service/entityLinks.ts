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
  DEFAULT_NAMESPACE,
  Entity,
  parseEntityRef,
  RELATION_OWNED_BY,
  stringifyEntityRef,
} from '@backstage/catalog-model';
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
  /** The owners of the given entities, each once. */
  ownersOf(entityRefs: string[]): string[];
};

/** Links for when the catalog could not be asked. */
export const NO_ENTITY_LINKS: ProxmoxEntityLinks = {
  forInstance: () => [],
  forNode: () => [],
  forGuest: () => [],
  ownersOf: () => [],
};

/**
 * Who owns an entity: what the catalog resolved, and without relations what
 * the entity says, read as a group of its namespace unless it says more.
 */
export function ownersOfEntity(entity: Entity): string[] {
  const related = (entity.relations ?? [])
    .filter(relation => relation.type === RELATION_OWNED_BY)
    .map(relation => relation.targetRef);
  if (related.length > 0) {
    return related;
  }
  const owner = entity.spec?.owner;
  if (typeof owner !== 'string' || owner.trim() === '') {
    return [];
  }
  try {
    return [
      stringifyEntityRef(
        parseEntityRef(owner, {
          defaultKind: 'group',
          defaultNamespace: entity.metadata.namespace ?? DEFAULT_NAMESPACE,
        }),
      ),
    ];
  } catch {
    return [];
  }
}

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

  const owners = new Map<string, string[]>();
  for (const entity of entities) {
    owners.set(stringifyEntityRef(entity), ownersOfEntity(entity));
  }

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
    ownersOf: refs =>
      [...new Set(refs.flatMap(ref => owners.get(ref) ?? []))].sort(),
    forGuest: (host, guest) =>
      [
        ...get(`${host}|guest|${guest.vmid}`),
        ...(groups.get(host) ?? [])
          .filter(group => isGroupMember(group.selector, guest))
          .map(group => group.ref),
      ].sort(),
  };
}

/** An entity whose Proxmox annotations name something that is not there. */
export type MissingProxmoxTarget = {
  entityRef: string;
  /** The instance the entity belongs to; left out when it names none. */
  host?: string;
  /** What is missing, as the rest of a sentence about the entity. */
  problem: string;
};

/** What exists on the instances that could be read. */
export type KnownProxmoxResources = {
  /** The hosts that were read; entities of other hosts are not judged. */
  hosts: string[];
  nodes: Array<{ instance: string; node: string }>;
  guests: Array<GroupCandidate & { instance: string }>;
};

/**
 * The entities whose annotations point at nothing: an instance that is not
 * configured, a node or guest that does not exist, a tag or pool that
 * selects no guest, or annotations that cannot be understood. Instances are
 * resolved as {@link indexEntityLinks} does.
 */
export function findMissingTargets(
  entities: Entity[],
  instances: ProxmoxInstanceIdentity[],
  known: KnownProxmoxResources,
): MissingProxmoxTarget[] {
  const missing: MissingProxmoxTarget[] = [];
  if (instances.length === 0) {
    return missing;
  }
  const titleOf = (host: string) =>
    instances.find(instance => instance.host === host)?.title ?? host;

  for (const entity of entities) {
    const entityRef = stringifyEntityRef(entity);
    let target;
    try {
      target = resolveProxmoxTarget(entity.metadata.annotations);
    } catch (error) {
      missing.push({
        entityRef,
        problem: `has Proxmox annotations that cannot be understood: ${
          (error as Error).message
        }`,
      });
      continue;
    }

    let host: string | undefined;
    if (target.instance) {
      const wanted = target.instance.toLocaleLowerCase('en-US');
      host = instances.find(
        candidate =>
          candidate.host.toLocaleLowerCase('en-US') === wanted ||
          candidate.title.toLocaleLowerCase('en-US') === wanted,
      )?.host;
      if (!host) {
        missing.push({
          entityRef,
          problem: `names the Proxmox instance "${target.instance}", which is not configured`,
        });
        continue;
      }
    } else if (instances.length === 1) {
      host = instances[0].host;
    } else {
      missing.push({
        entityRef,
        problem: `names no Proxmox instance, and ${instances.length} are configured`,
      });
      continue;
    }
    // Nothing can be said about an instance that was not read.
    if (!known.hosts.includes(host)) {
      continue;
    }

    const on = `on "${titleOf(host)}"`;
    const guests = known.guests.filter(guest => guest.instance === host);
    const exists = (vmid: number) => guests.some(guest => guest.vmid === vmid);
    let problem: string | undefined;

    if (target.kind === 'guest') {
      if (!exists(target.vmid)) {
        problem = `names the guest ${target.vmid}, which does not exist ${on}`;
      }
    } else if (target.kind === 'node') {
      const { node } = target;
      if (!known.nodes.some(n => n.instance === host && n.node === node)) {
        problem = `names the node "${node}", which does not exist ${on}`;
      }
    } else if (target.kind === 'guests' && target.vmids) {
      const gone = target.vmids.filter(vmid => !exists(vmid));
      if (gone.length === 1) {
        problem = `names the guest ${gone[0]}, which does not exist ${on}`;
      } else if (gone.length > 1) {
        problem = `names the guests ${gone.join(
          ', ',
        )}, which do not exist ${on}`;
      }
    } else if (target.kind === 'guests') {
      const selector: ProxmoxGuestGroupSelector = target;
      if (!guests.some(guest => isGroupMember(selector, guest))) {
        const by = [
          selector.tags?.length
            ? `the tag${selector.tags.length > 1 ? 's' : ''} ${selector.tags
                .map(tag => `"${tag}"`)
                .join(', ')}`
            : undefined,
          selector.pool ? `the pool "${selector.pool}"` : undefined,
        ]
          .filter(Boolean)
          .join(' and ');
        problem = `selects ${by}, which matches no guest ${on}`;
      }
    }

    if (problem) {
      missing.push({ entityRef, host, problem });
    }
  }

  return missing.sort((a, b) => a.entityRef.localeCompare(b.entityRef));
}
