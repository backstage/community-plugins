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
  readSchedulerServiceTaskScheduleDefinitionFromConfig,
  RootConfigService,
  SchedulerServiceTaskScheduleDefinition,
} from '@backstage/backend-plugin-api';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { Config } from '@backstage/config';
import { InputError } from '@backstage/errors';

const CONFIG_KEY = 'catalog.providers.proxmox';

const DEFAULT_SCHEDULE: SchedulerServiceTaskScheduleDefinition = {
  frequency: { minutes: 30 },
  timeout: { minutes: 3 },
  initialDelay: { seconds: 3 },
};

/**
 * Whether guests of one kind are ingested: all of them, none of them, or only
 * those that carry at least one of the listed Proxmox tags.
 */
export type ProxmoxGuestSelection = boolean | string[];

/** Which kinds of Proxmox objects are ingested. */
export type ProxmoxEntityTypes = {
  instances: boolean;
  nodes: boolean;
  vms: ProxmoxGuestSelection;
  containers: ProxmoxGuestSelection;
};

/**
 * Where the owner of a virtual machine or container comes from, before the
 * configured owner: a tag, then the description, then the pool.
 */
export type ProxmoxOwnership = {
  /** Lower case. `owner-` makes the tag `owner-team-a` the group `team-a`. */
  tagPrefix?: string;
  /** Whether "owned by …" in the description of a guest names its owner. */
  description: boolean;
  /** Owners by resource pool, as full entity references. */
  pools: Record<string, string>;
};

/** Ownership as it is without configuration: the configured owner only. */
export const NO_OWNERSHIP: ProxmoxOwnership = { description: false, pools: {} };

/** The `catalog.providers.proxmox` configuration with its defaults applied. */
export type ProxmoxProviderConfig = ProxmoxEntityTypes & {
  owner: string;
  ownership: ProxmoxOwnership;
  schedule: SchedulerServiceTaskScheduleDefinition;
};

function readBoolean(config: Config | undefined, key: string): boolean {
  // getOptionalBoolean rejects any other type with an error naming the key.
  return config?.getOptionalBoolean(key) ?? false;
}

/**
 * Reads an option that is either a boolean or a list of tags. An empty list
 * selects nothing, which is the same as `false`.
 */
function readGuestSelection(
  config: Config | undefined,
  key: string,
): ProxmoxGuestSelection {
  const value = config?.getOptional(key);
  if (!Array.isArray(value)) {
    try {
      return readBoolean(config, key);
    } catch {
      throw new InputError(
        `Invalid value for config key '${CONFIG_KEY}.${key}': expected a boolean or a list of tags`,
      );
    }
  }
  const tags = value.map(tag => (typeof tag === 'string' ? tag.trim() : ''));
  if (tags.some(tag => !tag)) {
    throw new InputError(
      `Invalid value for config key '${CONFIG_KEY}.${key}': every entry of the list must be a non-empty tag`,
    );
  }
  return tags.length ? tags : false;
}

/**
 * An owner as a full entity reference: a group in the default namespace
 * unless it says otherwise. Throws for what cannot name an entity.
 */
export function ownerRef(value: string): string {
  const ref = parseEntityRef(value, {
    defaultKind: 'group',
    defaultNamespace: 'default',
  });
  const part = /^[a-z0-9]([-_.a-z0-9]{0,61}[a-z0-9])?$/i;
  if (
    !/^[a-z][a-z0-9]*$/i.test(ref.kind) ||
    !part.test(ref.namespace) ||
    !part.test(ref.name)
  ) {
    throw new InputError(`"${value}" is not an entity reference`);
  }
  return stringifyEntityRef(ref);
}

function readOwnership(config: Config | undefined): ProxmoxOwnership {
  const ownership = config?.getOptionalConfig('ownership');
  const key = `${CONFIG_KEY}.ownership`;

  const tagPrefix = ownership
    ?.getOptionalString('tagPrefix')
    ?.trim()
    .toLocaleLowerCase('en-US');
  const pools: Record<string, string> = {};
  const poolsConfig = ownership?.getOptionalConfig('pools');
  for (const pool of poolsConfig?.keys() ?? []) {
    const value = poolsConfig!.getString(pool);
    try {
      pools[pool] = ownerRef(value);
    } catch {
      throw new InputError(
        `Invalid value for config key '${key}.pools.${pool}': expected an entity reference such as group:default/team-a, got "${value}"`,
      );
    }
  }
  return {
    ...(tagPrefix ? { tagPrefix } : {}),
    description: ownership?.getOptionalBoolean('description') ?? false,
    pools,
  };
}

export function readProxmoxProviderConfig(
  rootConfig: RootConfigService,
): ProxmoxProviderConfig {
  const config = rootConfig.getOptionalConfig(CONFIG_KEY);
  const schedule = config?.getOptionalConfig('schedule');

  return {
    instances: readBoolean(config, 'instances'),
    nodes: readBoolean(config, 'nodes'),
    vms: readGuestSelection(config, 'vms'),
    containers: readGuestSelection(config, 'containers'),
    owner: config?.getOptionalString('owner') ?? 'unknown',
    ownership: readOwnership(config),
    schedule: schedule
      ? readSchedulerServiceTaskScheduleDefinitionFromConfig(schedule)
      : DEFAULT_SCHEDULE,
  };
}

export function isAnyTypeEnabled(types: ProxmoxEntityTypes): boolean {
  return [types.instances, types.nodes, types.vms, types.containers].some(
    Boolean,
  );
}
