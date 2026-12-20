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
  proxmoxGuestPowerPermission,
  PROXMOX_RESOURCE_TYPE,
} from '@backstage-community/plugin-proxmox-common';
import {
  AuthorizeResult,
  PermissionCondition,
  PermissionCriteria,
} from '@backstage/plugin-permission-common';
import {
  createProxmoxConditionalDecision,
  proxmoxConditions,
} from './conditions';
import { ProxmoxPermissionResource } from './resource';
import { proxmoxPermissionRules } from './rules';

const HOMELAB = 'pve.example.com:8006';
const OFFICE = 'office.example.com:8006';

const resources: Record<string, ProxmoxPermissionResource> = {
  homelab: { kind: 'instance', instance: HOMELAB, tags: [] },
  node: { kind: 'node', instance: HOMELAB, node: 'pve1', tags: [] },
  storage: { kind: 'storage', instance: HOMELAB, storage: 'local', tags: [] },
  pooled: {
    kind: 'storage',
    instance: HOMELAB,
    storage: 'tank',
    pool: 'team-a',
    tags: [],
  },
  web: {
    kind: 'guest',
    instance: HOMELAB,
    node: 'pve1',
    vmid: 101,
    pool: 'team-a',
    tags: ['Web', 'prod'],
  },
  cache: {
    kind: 'guest',
    instance: HOMELAB,
    node: 'pve1',
    vmid: 102,
    pool: 'team-b',
    tags: ['cache'],
  },
  bare: { kind: 'guest', instance: OFFICE, node: 'o1', vmid: 101, tags: [] },
  office: { kind: 'instance', instance: OFFICE, tags: [] },
};

/** The names of the resources a rule matches, by `apply` and by `toQuery`. */
function matched<TParams>(
  rule: {
    apply(resource: ProxmoxPermissionResource, params: TParams): boolean;
    toQuery(params: TParams): unknown;
  },
  params: TParams,
): string[] {
  const names = Object.keys(resources).filter(name =>
    rule.apply(resources[name], params),
  );
  const filter = rule.toQuery(params) as (
    resource: ProxmoxPermissionResource,
  ) => boolean;
  expect(
    Object.keys(resources).filter(name => filter(resources[name])),
  ).toEqual(names);
  return names;
}

describe('Proxmox permission rules', () => {
  const { isInstance, isInPool, hasTag, isKind } = proxmoxPermissionRules;

  it('select by instance, pool, tag and kind', () => {
    expect(
      matched(isInstance, { instances: ['PVE.example.com:8006 '] }),
    ).toEqual(['homelab', 'node', 'storage', 'pooled', 'web', 'cache']);
    expect(matched(isInstance, { instances: [OFFICE, 'other:8006'] })).toEqual([
      'bare',
      'office',
    ]);
    // Without the port it is another address.
    expect(matched(isInstance, { instances: ['pve.example.com'] })).toEqual([]);

    expect(matched(isInPool, { pools: ['team-a'] })).toEqual(['pooled', 'web']);
    expect(matched(isInPool, { pools: ['team-a', 'team-b'] })).toEqual([
      'pooled',
      'web',
      'cache',
    ]);
    // Pool names are what Proxmox says, to the letter.
    expect(matched(isInPool, { pools: ['Team-A'] })).toEqual([]);

    expect(matched(hasTag, { tags: ['web', 'db'] })).toEqual(['web']);
    expect(matched(hasTag, { tags: ['CACHE', 'prod'] })).toEqual([
      'web',
      'cache',
    ]);
    expect(matched(hasTag, { tags: ['we'] })).toEqual([]);

    expect(matched(isKind, { kinds: ['instance', 'node'] })).toEqual([
      'homelab',
      'node',
      'office',
    ]);
    expect(matched(isKind, { kinds: ['storage'] })).toEqual([
      'storage',
      'pooled',
    ]);

    // A resource pool is a resource too: who may see the guests of a pool
    // may see that pool.
    const pool = (name: string): ProxmoxPermissionResource => ({
      kind: 'pool',
      instance: HOMELAB,
      pool: name,
      tags: [],
    });
    expect(
      ['team-a', 'team-b'].filter(name =>
        isInPool.apply(pool(name), { pools: ['team-a'] }),
      ),
    ).toEqual(['team-a']);
    expect(isInstance.apply(pool('team-a'), { instances: [HOMELAB] })).toBe(
      true,
    );
    expect(isInstance.apply(pool('team-a'), { instances: [OFFICE] })).toBe(
      false,
    );
    expect(isKind.apply(pool('team-a'), { kinds: ['pool'] })).toBe(true);
    expect(isKind.apply(pool('team-a'), { kinds: ['guest'] })).toBe(false);
    expect(isKind.apply(resources.web, { kinds: ['pool'] })).toBe(false);
    expect(hasTag.apply(pool('team-a'), { tags: ['web'] })).toBe(false);
  });

  it('describe themselves and refuse parameters that select nothing', () => {
    expect(
      Object.values(proxmoxPermissionRules).map(rule => [
        rule.name,
        rule.resourceType,
      ]),
    ).toEqual([
      ['IS_INSTANCE', PROXMOX_RESOURCE_TYPE],
      ['IS_IN_POOL', PROXMOX_RESOURCE_TYPE],
      ['HAS_TAG', PROXMOX_RESOURCE_TYPE],
      ['IS_KIND', PROXMOX_RESOURCE_TYPE],
    ]);

    const schema = (rule: { paramsSchema?: unknown }) =>
      rule.paramsSchema as { safeParse(value: unknown): { success: boolean } };
    expect(schema(isInstance).safeParse({ instances: [HOMELAB] }).success).toBe(
      true,
    );
    expect(schema(isInstance).safeParse({ instances: [] }).success).toBe(false);
    expect(schema(isInPool).safeParse({}).success).toBe(false);
    expect(schema(hasTag).safeParse({ tags: [''] }).success).toBe(false);
    expect(schema(isKind).safeParse({ kinds: ['guest'] }).success).toBe(true);
    expect(schema(isKind).safeParse({ kinds: ['vm'] }).success).toBe(false);
  });

  it('become conditions and a decision for a policy', () => {
    const conditions: PermissionCriteria<
      PermissionCondition<typeof PROXMOX_RESOURCE_TYPE>
    > & { anyOf: unknown[] } = {
      anyOf: [
        proxmoxConditions.isInPool({ pools: ['team-a'] }),
        proxmoxConditions.isKind({ kinds: ['instance', 'node'] }),
      ],
    };
    expect(conditions.anyOf[0]).toEqual({
      rule: 'IS_IN_POOL',
      resourceType: PROXMOX_RESOURCE_TYPE,
      params: { pools: ['team-a'] },
    });
    expect(
      createProxmoxConditionalDecision(proxmoxGuestPowerPermission, conditions),
    ).toEqual({
      result: AuthorizeResult.CONDITIONAL,
      pluginId: 'proxmox',
      resourceType: PROXMOX_RESOURCE_TYPE,
      conditions,
    });
    expect(Object.keys(proxmoxConditions)).toEqual([
      'isInstance',
      'isInPool',
      'hasTag',
      'isKind',
    ]);
  });
});
