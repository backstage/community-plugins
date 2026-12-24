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

import { InputError, NotFoundError } from '@backstage/errors';
import {
  PROXMOX_INSTANCE_ANNOTATION,
  PROXMOX_NODE_ANNOTATION,
  PROXMOX_POOL_ANNOTATION,
  PROXMOX_TAG_ANNOTATION,
  PROXMOX_VMID_ANNOTATION,
  ProxmoxGuestGroupSelector,
} from '@backstage-community/plugin-proxmox-common';

/** Several guests: named by id, or selected by tag and pool. */
export type ProxmoxGuestGroupTarget = {
  kind: 'guests';
} & ProxmoxGuestGroupSelector;

/** The Proxmox object an entity's annotations refer to. */
export type ProxmoxTarget = {
  /** Host or title of the connection; absent when the entity names none. */
  instance?: string;
} & (
  | { kind: 'guest'; vmid: number }
  | ProxmoxGuestGroupTarget
  | { kind: 'node'; node: string }
  | { kind: 'instance' }
);

const list = (value: string): string[] =>
  value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

/**
 * Decides which Proxmox object an entity refers to: a guest when it has a
 * `vmid`, or a group of guests when it has several; otherwise the guests
 * selected by `tag` and `pool`; otherwise a node; otherwise the instance.
 * The node annotation of a guest is deliberately ignored, as guests move
 * between nodes.
 */
export function resolveProxmoxTarget(
  annotations: Record<string, string> | undefined,
): ProxmoxTarget {
  const instance = annotations?.[PROXMOX_INSTANCE_ANNOTATION]?.trim();
  const node = annotations?.[PROXMOX_NODE_ANNOTATION]?.trim();
  const vmid = annotations?.[PROXMOX_VMID_ANNOTATION]?.trim();
  const tags = list(annotations?.[PROXMOX_TAG_ANNOTATION] ?? '');
  const pool = annotations?.[PROXMOX_POOL_ANNOTATION]?.trim();
  const base = instance ? { instance } : {};

  if (vmid !== undefined && vmid !== '') {
    const ids = list(vmid);
    const invalid = ids.find(id => !/^[1-9][0-9]*$/.test(id));
    if (invalid !== undefined || ids.length === 0) {
      throw new InputError(
        `The "${PROXMOX_VMID_ANNOTATION}" annotation must be a positive integer or a comma-separated list of them, but is "${vmid}"`,
      );
    }
    const vmids = [...new Set(ids.map(Number))].sort((a, b) => a - b);
    return vmids.length === 1
      ? { ...base, kind: 'guest', vmid: vmids[0] }
      : { ...base, kind: 'guests', vmids };
  }
  if (tags.length || pool) {
    return {
      ...base,
      kind: 'guests',
      ...(tags.length ? { tags } : {}),
      ...(pool ? { pool } : {}),
    };
  }
  if (node) {
    return { ...base, kind: 'node', node };
  }
  if (instance) {
    return { ...base, kind: 'instance' };
  }
  throw new NotFoundError(
    `The entity has no Proxmox annotations; expected "${PROXMOX_INSTANCE_ANNOTATION}", "${PROXMOX_NODE_ANNOTATION}", "${PROXMOX_VMID_ANNOTATION}", "${PROXMOX_TAG_ANNOTATION}" or "${PROXMOX_POOL_ANNOTATION}"`,
  );
}

/** What membership in a group is decided by. */
export type GroupCandidate = {
  vmid: number;
  tags: string[];
  pool?: string;
  template: boolean;
};

/**
 * Whether a guest belongs to a group. Named ids always do; a selector takes
 * the guests that have one of its tags and are in its pool, but no templates.
 */
export function isGroupMember(
  selector: ProxmoxGuestGroupSelector,
  guest: GroupCandidate,
): boolean {
  if (selector.vmids) {
    return selector.vmids.includes(guest.vmid);
  }
  if (guest.template) {
    return false;
  }
  if (selector.tags?.length) {
    const wanted = selector.tags.map(tag => tag.toLocaleLowerCase('en-US'));
    if (
      !guest.tags.some(tag => wanted.includes(tag.toLocaleLowerCase('en-US')))
    ) {
      return false;
    }
  }
  return selector.pool === undefined || guest.pool === selector.pool;
}
