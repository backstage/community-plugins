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
  PROXMOX_VMID_ANNOTATION,
} from '@backstage-community/plugin-proxmox-common';

/** The Proxmox object an entity's annotations refer to. */
export type ProxmoxTarget = {
  /** Host or title of the connection; absent when the entity names none. */
  instance?: string;
} & (
  | { kind: 'guest'; vmid: number }
  | { kind: 'node'; node: string }
  | { kind: 'instance' }
);

/**
 * Decides which Proxmox object an entity refers to: a guest when it has a
 * `vmid`, otherwise a node, otherwise the instance. The node annotation of a
 * guest is deliberately ignored, as guests move between nodes.
 */
export function resolveProxmoxTarget(
  annotations: Record<string, string> | undefined,
): ProxmoxTarget {
  const instance = annotations?.[PROXMOX_INSTANCE_ANNOTATION]?.trim();
  const node = annotations?.[PROXMOX_NODE_ANNOTATION]?.trim();
  const vmid = annotations?.[PROXMOX_VMID_ANNOTATION]?.trim();
  const base = instance ? { instance } : {};

  if (vmid !== undefined && vmid !== '') {
    if (!/^[1-9][0-9]*$/.test(vmid)) {
      throw new InputError(
        `The "${PROXMOX_VMID_ANNOTATION}" annotation must be a positive integer, but is "${vmid}"`,
      );
    }
    return { ...base, kind: 'guest', vmid: Number(vmid) };
  }
  if (node) {
    return { ...base, kind: 'node', node };
  }
  if (instance) {
    return { ...base, kind: 'instance' };
  }
  throw new NotFoundError(
    `The entity has no Proxmox annotations; expected "${PROXMOX_INSTANCE_ANNOTATION}", "${PROXMOX_NODE_ANNOTATION}" or "${PROXMOX_VMID_ANNOTATION}"`,
  );
}
