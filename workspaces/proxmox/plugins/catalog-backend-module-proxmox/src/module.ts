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
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import {
  DefaultProxmoxConnectionsService,
  ProxmoxClient,
  ProxmoxFetch,
  resolveProxmoxConnections,
} from '@backstage-community/plugin-proxmox-node';
import { isAnyTypeEnabled, readProxmoxProviderConfig } from './config';
import { ProxmoxEntityProvider } from './ProxmoxEntityProvider';

/**
 * Creates the module. The `fetchApi` option exists so that tests can stand in
 * for the Proxmox instances.
 */
export function createCatalogModuleProxmox(options?: {
  fetchApi?: ProxmoxFetch;
}) {
  return createBackendModule({
    pluginId: 'catalog',
    moduleId: 'proxmox',
    register(reg) {
      reg.registerInit({
        deps: {
          catalog: catalogProcessingExtensionPoint,
          config: coreServices.rootConfig,
          logger: coreServices.logger,
          scheduler: coreServices.scheduler,
        },
        async init({ catalog, config, logger, scheduler }) {
          const providerConfig = readProxmoxProviderConfig(config);
          if (!isAnyTypeEnabled(providerConfig)) {
            logger.info(
              'Proxmox catalog ingestion is disabled; set "instances", "nodes", "vms" or "containers" to true under "catalog.providers.proxmox" to enable it',
            );
            return;
          }

          // Connections are matched against the plugin this module runs in,
          // so ingestion can be given other credentials than the actions.
          const connections = resolveProxmoxConnections({
            config,
            pluginId: 'catalog',
            logger,
          });
          if (connections.length === 0) {
            logger.info(
              'No Proxmox connection is available for catalog ingestion; add an entry with "type: proxmox" to the "connections" config, or to "proxmox.connections"',
            );
            return;
          }

          const connectionsService =
            DefaultProxmoxConnectionsService.create(connections);
          for (const { baseUrl } of connections) {
            const connection = await connectionsService.find({
              type: 'proxmox',
              query: { url: baseUrl },
              authMethods: ['token', 'password'],
            });
            catalog.addEntityProvider(
              new ProxmoxEntityProvider({
                connection,
                client: ProxmoxClient.create({
                  connection,
                  logger,
                  fetchApi: options?.fetchApi,
                }),
                entityOptions: providerConfig,
                logger,
                taskRunner: scheduler.createScheduledTaskRunner(
                  providerConfig.schedule,
                ),
              }),
            );
          }

          logger.info(
            `Ingesting Proxmox catalog entities from ${
              connections.length
            } connection(s): ${connections
              .map(connection => connection.title)
              .join(', ')}`,
          );
        },
      });
    },
  });
}

/**
 * Registers an entity provider for every configured Proxmox connection.
 *
 * @public
 */
export const catalogModuleProxmox = createCatalogModuleProxmox();
