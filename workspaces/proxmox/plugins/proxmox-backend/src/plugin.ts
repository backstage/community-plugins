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
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import {
  registerProxmoxActions,
  registerProxmoxInventoryActions,
} from './actions';
import { proxmoxPermissions } from '@backstage-community/plugin-proxmox-common';
import { ProxmoxPermissionResources } from './service/ProxmoxPermissionResources';
import { ProxmoxDetailsService } from './service/ProxmoxDetailsService';
import { ProxmoxInventoryService } from './service/ProxmoxInventoryService';
import { ProxmoxGuestInfoService } from './service/ProxmoxGuestInfoService';
import { ProxmoxGuestProtectionService } from './service/ProxmoxGuestProtectionService';
import { ProxmoxHealthService } from './service/ProxmoxHealthService';
import { ProxmoxCapacityService } from './service/ProxmoxCapacityService';
import { ProxmoxMaintenanceService } from './service/ProxmoxMaintenanceService';
import { ProxmoxReportService } from './service/ProxmoxReportService';
import { ProxmoxPowerService } from './service/ProxmoxPowerService';
import { ProxmoxTasksService } from './service/ProxmoxTasksService';
import { ProxmoxUsageHistoryService } from './service/ProxmoxUsageHistoryService';
import { createRouter } from './service/router';
import {
  connectionHost,
  DefaultProxmoxConnectionsService,
  proxmoxPermissionResourceRef,
  proxmoxPermissionRules,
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
        auditor: coreServices.auditor,
        catalog: catalogServiceRef,
        config: coreServices.rootConfig,
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
        permissions: coreServices.permissions,
        permissionsRegistry: coreServices.permissionsRegistry,
      },
      async init({
        actionsRegistry,
        auditor,
        catalog,
        config,
        httpAuth,
        httpRouter,
        logger,
        permissions,
        permissionsRegistry,
      }) {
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

        const connectionsService =
          DefaultProxmoxConnectionsService.create(connections);

        registerProxmoxActions(actionsRegistry, {
          connections: connectionsService,
          logger,
        });

        const details = new ProxmoxDetailsService({
          connections: connectionsService,
          logger,
        });
        const resources = new ProxmoxPermissionResources({ details, logger });
        const instances = connections.map(connection => ({
          title: connection.title,
          host: connectionHost(connection),
        }));
        const inventory = new ProxmoxInventoryService({
          instances,
          details,
          catalog,
          logger,
        });

        // Both permissions are decided per resource, so that a policy can
        // answer with conditions. The permission framework asks back about
        // single resources, for the permission checks of the frontend.
        permissionsRegistry.addResourceType({
          resourceRef: proxmoxPermissionResourceRef,
          permissions: proxmoxPermissions,
          rules: Object.values(proxmoxPermissionRules),
          getResources: refs => resources.findByRefs(refs),
        });
        const health = new ProxmoxHealthService({ details });
        const reports = new ProxmoxReportService({
          inventory,
          details,
          instances,
          logger,
        });
        // Includes the rules that modules add to the resource type.
        const permissionRules = permissionsRegistry.getPermissionRuleset(
          proxmoxPermissionResourceRef,
        );
        const capacity = new ProxmoxCapacityService({
          inventory,
          details,
          logger,
        });
        const maintenance = new ProxmoxMaintenanceService({
          inventory,
          details,
          logger,
        });
        registerProxmoxInventoryActions(actionsRegistry, {
          permissions,
          inventory,
          reports,
          health,
          capacity,
          maintenance,
          instances,
          permissionRules,
        });
        httpRouter.use(
          createRouter({
            httpAuth,
            permissions,
            catalog,
            details,
            usage: new ProxmoxUsageHistoryService({ details }),
            power: new ProxmoxPowerService({ details }),
            guestInfo: new ProxmoxGuestInfoService({ details }),
            protection: new ProxmoxGuestProtectionService({ details }),
            tasks: new ProxmoxTasksService({ details }),
            health,
            auditor,
            resources,
            permissionRules,
            inventory,
            reports,
            capacity,
            maintenance,
          }),
        );
      },
    });
  },
});
