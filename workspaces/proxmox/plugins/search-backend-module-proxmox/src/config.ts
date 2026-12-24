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
import { InputError } from '@backstage/errors';

const CONFIG_KEY = 'search.collators.proxmox';

const DEFAULT_SCHEDULE: SchedulerServiceTaskScheduleDefinition = {
  frequency: { minutes: 10 },
  timeout: { minutes: 3 },
  initialDelay: { seconds: 3 },
};

export const DEFAULT_PAGE_PATH = '/proxmox';

/** The `search.collators.proxmox` configuration with its defaults applied. */
export type ProxmoxCollatorConfig = {
  schedule: SchedulerServiceTaskScheduleDefinition;
  /** Without a trailing slash. */
  pagePath: string;
};

export function readProxmoxCollatorConfig(
  rootConfig: RootConfigService,
): ProxmoxCollatorConfig {
  const config = rootConfig.getOptionalConfig(CONFIG_KEY);
  const schedule = config?.getOptionalConfig('schedule');
  const pagePath = config?.getOptionalString('pagePath') ?? DEFAULT_PAGE_PATH;
  if (!pagePath.startsWith('/')) {
    throw new InputError(
      `Invalid value for config key '${CONFIG_KEY}.pagePath': expected a path that starts with "/", got "${pagePath}"`,
    );
  }

  return {
    schedule: schedule
      ? readSchedulerServiceTaskScheduleDefinitionFromConfig(schedule)
      : DEFAULT_SCHEDULE,
    pagePath: pagePath.replace(/\/+$/, ''),
  };
}
