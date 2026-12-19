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
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { actionsRegistryServiceRef } from '@backstage/backend-plugin-api/alpha';
import { registerProxmoxActions } from './actions';
import {
  DefaultProxmoxConnectionsService,
  resolveProxmoxConnections,
} from '@backstage-community/plugin-proxmox-node';

/**
 * The Proxmox backend plugin.
 *
 * Registering under its own plugin id is what gives the actions the
 * `proxmox:` namespace — the actions registry derives an action's id from the
 * id of the plugin that hosts it, so a module attached to another plugin would
 * publish its actions under that plugin's name instead.
 *
 * @public
 */
export const proxmoxPlugin = createBackendPlugin({
  pluginId: 'proxmox',
  register(env) {
    env.registerInit({
      deps: {
        actionsRegistry: actionsRegistryServiceRef,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
      },
      async init({ actionsRegistry, config, logger }) {
        const connections = resolveProxmoxConnections({
          config,
          pluginId: 'proxmox',
          logger,
        });
        if (connections.length === 0) {
          logger.info(
            'No Proxmox connection is configured; the Proxmox actions are registered but will fail until one is added to the "connections" config or to "proxmox.connections"',
          );
        } else {
          logger.info(
            `Registering Proxmox actions for ${
              connections.length
            } connection(s): ${connections
              .map(connection => connection.title)
              .join(', ')}`,
          );
        }

        registerProxmoxActions(actionsRegistry, {
          connections: DefaultProxmoxConnectionsService.create(connections),
          logger,
        });
      },
    });
  },
});
