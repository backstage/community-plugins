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
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import { registerContainerActions } from './containers';
import { registerWaitForGuestAddresses } from './guestAddresses';
import { ProxmoxActionDeps } from './helpers';
import { registerListNodes } from './listNodes';
import { registerMigrationActions } from './migration';
import {
  registerCreatePool,
  registerDeletePool,
  registerUpdatePool,
} from './pools';
import { registerVmActions } from './vms';
import { registerWaitForTasks } from './waitForTasks';

export { type ProxmoxActionDeps } from './helpers';
export {
  type ProxmoxInventoryActionDeps,
  registerProxmoxInventoryActions,
} from './inventory';

/**
 * Registers the Proxmox actions that act on one connection. Those that read
 * the inventory are registered by `registerProxmoxInventoryActions`.
 */
export function registerProxmoxActions(
  registry: ActionsRegistryService,
  deps: ProxmoxActionDeps,
): void {
  const { authorize, afterAction } = deps;
  // One place to ask whether the caller may, and to hear that an action
  // ended, instead of one in every action.
  const actionsRegistry: ActionsRegistryService = {
    register(options) {
      registry.register({
        ...options,
        action: async context => {
          await authorize?.({
            action: options.name,
            input: context.input as Record<string, unknown>,
            credentials: context.credentials,
          });
          try {
            return await options.action(context);
          } finally {
            afterAction?.();
          }
        },
      });
    },
  };

  registerListNodes(actionsRegistry, deps);

  registerVmActions(actionsRegistry, deps);
  registerContainerActions(actionsRegistry, deps);

  registerCreatePool(actionsRegistry, deps);
  registerUpdatePool(actionsRegistry, deps);
  registerDeletePool(actionsRegistry, deps);

  registerWaitForTasks(actionsRegistry, deps);
  registerWaitForGuestAddresses(actionsRegistry, deps);

  registerMigrationActions(actionsRegistry, deps);
}

/** The names of the actions this plugin registers, without the plugin prefix. */
export { createActionAuthorizer, PROXMOX_ACTION_GUARDS } from './guards';

export const PROXMOX_ACTION_NAMES = [
  'list-nodes',
  'get-vm',
  'create-vm',
  'clone-vm',
  'update-vm-config',
  'set-vm-power-state',
  'delete-vm',
  'get-container',
  'create-container',
  'update-container-config',
  'set-container-power-state',
  'delete-container',
  'create-pool',
  'update-pool',
  'delete-pool',
  'wait-for-tasks',
  'wait-for-guest-addresses',
  'migrate-vm',
  'migrate-container',
  'drain-node',
  'list-guests',
  'get-report',
  'get-health',
  'get-capacity',
  'get-maintenance',
] as const;
