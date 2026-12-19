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

/** The `catalog.providers.proxmox` configuration with its defaults applied. */
export type ProxmoxProviderConfig = ProxmoxEntityTypes & {
  owner: string;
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
