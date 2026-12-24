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
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
  CommonValidatorFunctions,
  ResourceEntity,
} from '@backstage/catalog-model';
import {
  PROXMOX_INSTANCE_ANNOTATION,
  PROXMOX_NODE_ANNOTATION,
  PROXMOX_VMID_ANNOTATION,
} from '@backstage-community/plugin-proxmox-common';
import { createHash } from 'crypto';
import {
  NO_OWNERSHIP,
  ownerRef,
  ProxmoxEntityTypes,
  ProxmoxGuestSelection,
  ProxmoxOwnership,
} from './config';

const MAX_NAME_LENGTH = 63;
const HASH_LENGTH = 8;

/** An entry of the Proxmox `/cluster/resources` inventory. */
export type ProxmoxResource = {
  type: string;
  node?: string;
  vmid?: number;
  name?: string;
  template?: number | boolean;
  tags?: string;
  pool?: string;
};

export type ProxmoxEntityOptions = ProxmoxEntityTypes & {
  owner: string;
  ownership?: ProxmoxOwnership;
};

/** Turns arbitrary text into a run of name characters with single separators. */
function sanitizeNamePart(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/[-_.]{2,}/g, match => match[0])
    .replace(/^[-_.]+|[-_.]+$/g, '');
}

/**
 * Entity names are limited to 63 characters. A longer name is cut and gets a
 * hash of the full name appended, so it stays unique and stable.
 */
function entityName(...parts: string[]): string {
  const name = parts.map(sanitizeNamePart).join('-');
  if (name.length <= MAX_NAME_LENGTH) {
    return name;
  }
  const hash = createHash('sha256')
    .update(name)
    .digest('hex')
    .slice(0, HASH_LENGTH);
  const head = name
    .slice(0, MAX_NAME_LENGTH - HASH_LENGTH - 1)
    .replace(/[-_.]+$/, '');
  return `${head}-${hash}`;
}

function resourceRef(name: string): string {
  return `resource:default/${name}`;
}

/** Converts a Proxmox tag to the form it has as a catalog tag. */
function catalogTag(tag: string): string {
  return tag
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9+#:]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function entityTags(resource: ProxmoxResource): string[] {
  const tags = (resource.tags ?? '')
    .split(/[;,\s]+/)
    .map(catalogTag)
    .filter(tag => CommonValidatorFunctions.isValidTag(tag));
  if (resource.template) {
    tags.push('template');
  }
  return [...new Set(tags)].sort();
}

/**
 * Whether a guest with the given entity tags is ingested. A list of tags
 * selects the guests that carry at least one of them; the comparison is done
 * on catalog tags, so it ignores case and covers the `template` tag.
 */
function isSelected(selection: ProxmoxGuestSelection, tags: string[]): boolean {
  if (typeof selection === 'boolean') {
    return selection;
  }
  return selection.some(tag => tags.includes(catalogTag(tag)));
}

const isGuestResource = (resource: ProxmoxResource) =>
  (resource.type === 'qemu' || resource.type === 'lxc') &&
  resource.vmid !== undefined;

/** The owner an owner tag names: the group called like the rest of the tag. */
function ownerFromTags(
  resource: ProxmoxResource,
  tagPrefix: string | undefined,
): string | undefined {
  if (!tagPrefix) {
    return undefined;
  }
  const names = (resource.tags ?? '')
    .split(/[;,\s]+/)
    .map(tag => tag.toLocaleLowerCase('en-US'))
    .filter(tag => tag.startsWith(tagPrefix) && tag.length > tagPrefix.length)
    .map(tag => tag.slice(tagPrefix.length))
    .sort();
  for (const name of names) {
    try {
      return ownerRef(`group:default/${name}`);
    } catch {
      // Not a name an entity can have; the next tag may be.
    }
  }
  return undefined;
}

const OWNER_IN_DESCRIPTION =
  /\b(?:owned\s+by\s*[:=]?|owner\s*[:=])\s*((?:[a-z]+:)?(?:[a-z0-9._-]+\/)?[a-z0-9._-]+)/i;

/**
 * The owner a description names with "owned by <reference>" or "Owner:
 * <reference>": a group or a user, a group in the default namespace when the
 * reference says no more than a name.
 */
export function ownerFromDescription(
  description: string | undefined,
): string | undefined {
  const reference = description
    ?.match(OWNER_IN_DESCRIPTION)?.[1]
    // The end of a sentence is not part of the name.
    .replace(/[._-]+$/, '');
  if (!reference) {
    return undefined;
  }
  try {
    const owner = ownerRef(reference);
    return /^(group|user):/.test(owner) ? owner : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The guests whose description has to be read to know their owner: those
 * that are ingested and whose owner no tag decides. None unless the
 * description is a configured source.
 */
export function guestsToDescribe(
  resources: ProxmoxResource[],
  options: ProxmoxEntityOptions,
): Array<{ type: string; node: string; vmid: number }> {
  const ownership = options.ownership ?? NO_OWNERSHIP;
  if (!ownership.description) {
    return [];
  }
  return resources
    .filter(
      resource =>
        isGuestResource(resource) &&
        resource.node &&
        isSelected(
          resource.type === 'qemu' ? options.vms : options.containers,
          entityTags(resource),
        ) &&
        !ownerFromTags(resource, ownership.tagPrefix),
    )
    .map(resource => ({
      type: resource.type,
      node: resource.node!,
      vmid: resource.vmid!,
    }));
}

/**
 * Maps one Proxmox connection and its inventory to catalog entities.
 *
 * The owner of a guest is the one its owner tag names, else the one its
 * description names (`descriptions`, by guest id), else the one configured
 * for its pool, else the configured owner.
 *
 * The result only depends on what identifies and describes the objects, never
 * on their power state or resource usage, and is sorted, so that an unchanged
 * inventory always yields identical entities.
 */
export function proxmoxEntities(options: {
  connection: { title: string; baseUrl: string };
  resources: ProxmoxResource[];
  options: ProxmoxEntityOptions;
  descriptions?: ReadonlyMap<number, string>;
}): ResourceEntity[] {
  const { connection, resources, descriptions } = options;
  const { instances, nodes, vms, containers, owner } = options.options;
  const ownership = options.options.ownership ?? NO_OWNERSHIP;
  const guestOwner = (resource: ProxmoxResource): string | undefined =>
    ownerFromTags(resource, ownership.tagPrefix) ??
    (ownership.description
      ? ownerFromDescription(descriptions?.get(resource.vmid!))
      : undefined) ??
    (resource.pool ? ownership.pools[resource.pool] : undefined);

  const baseUrl = connection.baseUrl.replace(/\/+$/, '');
  const host = new URL(connection.baseUrl).host;
  const location = `url:${baseUrl}`;
  const instanceName = entityName(host);

  const entity = (input: {
    name: string;
    title: string;
    type: string;
    annotations?: Record<string, string>;
    uiPath?: string;
    tags?: string[];
    dependsOn?: string;
    owner?: string;
  }): ResourceEntity => ({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Resource',
    metadata: {
      name: input.name,
      title: input.title,
      annotations: {
        [ANNOTATION_LOCATION]: location,
        [ANNOTATION_ORIGIN_LOCATION]: location,
        [PROXMOX_INSTANCE_ANNOTATION]: host,
        ...input.annotations,
      },
      ...(input.tags?.length ? { tags: input.tags } : {}),
      links: [
        {
          title: 'Proxmox VE',
          url: input.uiPath
            ? `${baseUrl}/#v1:0:=${encodeURIComponent(input.uiPath)}`
            : baseUrl,
        },
      ],
    },
    spec: {
      type: input.type,
      owner: input.owner ?? owner,
      ...(input.dependsOn ? { dependsOn: [resourceRef(input.dependsOn)] } : {}),
    },
  });

  const nodeName = (node: string) => entityName(host, node);
  const instanceParent = instances ? instanceName : undefined;
  const guestParent = (node: string | undefined) =>
    nodes && node ? nodeName(node) : instanceParent;

  const entities = new Map<string, ResourceEntity>();
  const add = (result: ResourceEntity) => {
    if (!entities.has(result.metadata.name)) {
      entities.set(result.metadata.name, result);
    }
  };

  if (instances) {
    add(
      entity({
        name: instanceName,
        title: connection.title,
        type: 'proxmox-instance',
      }),
    );
  }

  for (const resource of resources) {
    if (resource.type === 'node' && nodes && resource.node) {
      add(
        entity({
          name: nodeName(resource.node),
          title: resource.node,
          type: 'proxmox-node',
          annotations: { [PROXMOX_NODE_ANNOTATION]: resource.node },
          uiPath: `node/${resource.node}`,
          dependsOn: instanceParent,
        }),
      );
      continue;
    }

    const isVm = resource.type === 'qemu';
    const isContainer = resource.type === 'lxc';
    if ((!isVm && !isContainer) || resource.vmid === undefined) {
      continue;
    }
    const tags = entityTags(resource);
    if (!isSelected(isVm ? vms : containers, tags)) {
      continue;
    }
    const vmid = String(resource.vmid);
    add(
      entity({
        name: entityName(host, vmid),
        title: resource.name || `${isVm ? 'VM' : 'CT'} ${vmid}`,
        type: isVm ? 'proxmox-vm' : 'proxmox-container',
        annotations: {
          ...(resource.node
            ? { [PROXMOX_NODE_ANNOTATION]: resource.node }
            : {}),
          [PROXMOX_VMID_ANNOTATION]: vmid,
        },
        uiPath: `${resource.type}/${vmid}`,
        tags,
        dependsOn: guestParent(resource.node),
        owner: guestOwner(resource),
      }),
    );
  }

  return [...entities.values()].sort((a, b) =>
    a.metadata.name < b.metadata.name ? -1 : 1,
  );
}

/** The catalog-safe identifier of the instance a connection points at. */
export function proxmoxInstanceId(connection: { baseUrl: string }): string {
  return entityName(new URL(connection.baseUrl).host);
}
