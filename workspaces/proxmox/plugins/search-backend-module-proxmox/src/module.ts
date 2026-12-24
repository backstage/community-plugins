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
import { searchIndexRegistryExtensionPoint } from '@backstage/plugin-search-backend-node/alpha';
import {
  DefaultProxmoxConnectionsService,
  ProxmoxClient,
  ProxmoxFetch,
  resolveProxmoxConnections,
} from '@backstage-community/plugin-proxmox-node';
import { readProxmoxCollatorConfig } from './config';
import {
  ProxmoxCollatorFactory,
  ProxmoxCollatorSource,
} from './ProxmoxCollatorFactory';

/**
 * Creates the module. The `fetchApi` option exists so that tests can stand in
 * for the Proxmox instances.
 */
export function createSearchModuleProxmoxCollator(options?: {
  fetchApi?: ProxmoxFetch;
}) {
  return createBackendModule({
    pluginId: 'search',
    moduleId: 'proxmox-collator',
    register(reg) {
      reg.registerInit({
        deps: {
          indexRegistry: searchIndexRegistryExtensionPoint,
          config: coreServices.rootConfig,
          logger: coreServices.logger,
          scheduler: coreServices.scheduler,
        },
        async init({ indexRegistry, config, logger, scheduler }) {
          const collatorConfig = readProxmoxCollatorConfig(config);

          // Connections are matched against the plugin this module runs in,
          // so indexing can be given other credentials than the actions.
          const connections = resolveProxmoxConnections({
            config,
            pluginId: 'search',
            logger,
          });
          if (connections.length === 0) {
            logger.info(
              'No Proxmox connection is available for search indexing; add an entry with "type: proxmox" to the "connections" config, or to "proxmox.connections", and list "search" in its "match.plugins" if it has one',
            );
            return;
          }

          const connectionsService =
            DefaultProxmoxConnectionsService.create(connections);
          const sources: ProxmoxCollatorSource[] = [];
          for (const { baseUrl } of connections) {
            const connection = await connectionsService.find({
              type: 'proxmox',
              query: { url: baseUrl },
              authMethods: ['token', 'password'],
            });
            sources.push({
              title: connection.title,
              client: ProxmoxClient.create({
                connection,
                logger,
                fetchApi: options?.fetchApi,
              }),
            });
          }

          indexRegistry.addCollator({
            schedule: scheduler.createScheduledTaskRunner(
              collatorConfig.schedule,
            ),
            factory: new ProxmoxCollatorFactory({
              sources,
              pagePath: collatorConfig.pagePath,
              logger,
            }),
          });

          logger.info(
            `Indexing Proxmox resources for search from ${
              sources.length
            } connection(s): ${sources.map(source => source.title).join(', ')}`,
          );
        },
      });
    },
  });
}

/**
 * Registers a collator that indexes the instances, nodes, virtual machines
 * and containers of every configured Proxmox connection.
 *
 * @public
 */
export const searchModuleProxmoxCollator = createSearchModuleProxmoxCollator();
