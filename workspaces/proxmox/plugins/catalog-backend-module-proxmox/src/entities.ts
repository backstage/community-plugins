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
import { createHash } from 'crypto';
import { ProxmoxEntityTypes, ProxmoxGuestSelection } from './config';

export const ANNOTATION_PROXMOX_INSTANCE = 'proxmox.com/instance';
export const ANNOTATION_PROXMOX_NODE = 'proxmox.com/node';
export const ANNOTATION_PROXMOX_VMID = 'proxmox.com/vmid';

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
};

export type ProxmoxEntityOptions = ProxmoxEntityTypes & { owner: string };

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

/**
 * Maps one Proxmox connection and its inventory to catalog entities.
 *
 * The result only depends on what identifies and describes the objects, never
 * on their power state or resource usage, and is sorted, so that an unchanged
 * inventory always yields identical entities.
 */
export function proxmoxEntities(options: {
  connection: { title: string; baseUrl: string };
  resources: ProxmoxResource[];
  options: ProxmoxEntityOptions;
}): ResourceEntity[] {
  const { connection, resources } = options;
  const { instances, nodes, vms, containers, owner } = options.options;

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
  }): ResourceEntity => ({
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Resource',
    metadata: {
      name: input.name,
      title: input.title,
      annotations: {
        [ANNOTATION_LOCATION]: location,
        [ANNOTATION_ORIGIN_LOCATION]: location,
        [ANNOTATION_PROXMOX_INSTANCE]: host,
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
      owner,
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
          annotations: { [ANNOTATION_PROXMOX_NODE]: resource.node },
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
            ? { [ANNOTATION_PROXMOX_NODE]: resource.node }
            : {}),
          [ANNOTATION_PROXMOX_VMID]: vmid,
        },
        uiPath: `${resource.type}/${vmid}`,
        tags,
        dependsOn: guestParent(resource.node),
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
