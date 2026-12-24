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

import { createPermissionRule } from '@backstage/plugin-permission-node';
// The packages allow Zod 3.25 and 4, and the permission library reads a v4
// schema correctly only from Zod 4.2 on. A v3 schema works with all of them.
import { z } from 'zod/v3';
import {
  ProxmoxPermissionResource,
  proxmoxPermissionResourceRef,
} from './resource';

const KINDS = ['instance', 'node', 'storage', 'guest', 'pool'] as const;

const lower = (values: string[]) =>
  new Set(values.map(value => value.trim().toLowerCase()));

const isInstanceMatches = (
  resource: ProxmoxPermissionResource,
  { instances }: { instances: string[] },
) => lower(instances).has(resource.instance.toLowerCase());

/**
 * Matches everything of the given instances: the instance itself, its nodes,
 * storages, virtual machines and containers.
 *
 * @public
 */
export const isInstance = createPermissionRule({
  resourceRef: proxmoxPermissionResourceRef,
  name: 'IS_INSTANCE',
  description:
    'Allow the resources of the given Proxmox instances: the instance, its nodes, storages and guests',
  paramsSchema: z.object({
    instances: z
      .array(z.string().min(1))
      .min(1)
      .describe(
        'Host and port of the instances, for example pve.example.com:8006',
      ),
  }),
  apply: isInstanceMatches,
  toQuery: params => resource => isInstanceMatches(resource, params),
});

const isInPoolMatches = (
  resource: ProxmoxPermissionResource,
  { pools }: { pools: string[] },
) => resource.pool !== undefined && pools.includes(resource.pool);

/**
 * Matches the virtual machines and containers that are in one of the given
 * resource pools.
 *
 * @public
 */
export const isInPool = createPermissionRule({
  resourceRef: proxmoxPermissionResourceRef,
  name: 'IS_IN_POOL',
  description:
    'Allow the guests that are in one of the given resource pools, and those pools',
  paramsSchema: z.object({
    pools: z
      .array(z.string().min(1))
      .min(1)
      .describe('Names of the resource pools'),
  }),
  apply: isInPoolMatches,
  toQuery: params => resource => isInPoolMatches(resource, params),
});

const hasTagMatches = (
  resource: ProxmoxPermissionResource,
  { tags }: { tags: string[] },
) => {
  const wanted = lower(tags);
  return resource.tags.some(tag => wanted.has(tag.toLowerCase()));
};

/**
 * Matches the virtual machines and containers that have at least one of the
 * given tags. Tags are compared without regard to case, as Proxmox does
 * unless it is configured otherwise.
 *
 * @public
 */
export const hasTag = createPermissionRule({
  resourceRef: proxmoxPermissionResourceRef,
  name: 'HAS_TAG',
  description: 'Allow the guests that have at least one of the given tags',
  paramsSchema: z.object({
    tags: z.array(z.string().min(1)).min(1).describe('The tags'),
  }),
  apply: hasTagMatches,
  toQuery: params => resource => hasTagMatches(resource, params),
});

const isKindMatches = (
  resource: ProxmoxPermissionResource,
  { kinds }: { kinds: string[] },
) => kinds.includes(resource.kind);

/**
 * Matches the resources of the given kinds. Meant to be combined with the
 * other rules, for example to let someone who may see the guests of a pool
 * also see the instances and nodes.
 *
 * @public
 */
export const isKind = createPermissionRule({
  resourceRef: proxmoxPermissionResourceRef,
  name: 'IS_KIND',
  description:
    'Allow the resources of the given kinds: instance, node, storage, guest or pool',
  paramsSchema: z.object({
    kinds: z.array(z.enum(KINDS)).min(1).describe('The kinds of resources'),
  }),
  apply: isKindMatches,
  toQuery: params => resource => isKindMatches(resource, params),
});

/**
 * The rules of the Proxmox permissions.
 *
 * @public
 */
export const proxmoxPermissionRules = { isInstance, isInPool, hasTag, isKind };
