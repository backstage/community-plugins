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
  readSchedulerServiceTaskScheduleDefinitionFromConfig,
} from '@backstage/backend-plugin-api';
import { actionsRegistryServiceRef } from '@backstage/backend-plugin-api/alpha';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { notificationService } from '@backstage/plugin-notifications-node';
import {
  createActionAuthorizer,
  registerProxmoxActions,
  registerProxmoxInventoryActions,
} from './actions';
import { clientFor } from './actions/helpers';
import { proxmoxPermissions } from '@backstage-community/plugin-proxmox-common';
import { ProxmoxPermissionResources } from './service/ProxmoxPermissionResources';
import { ProxmoxAudit } from './service/audit';
import { ProxmoxChoicesService } from './service/ProxmoxChoicesService';
import { ProxmoxDetailsService } from './service/ProxmoxDetailsService';
import { ProxmoxInventoryService } from './service/ProxmoxInventoryService';
import { ProxmoxGuestInfoService } from './service/ProxmoxGuestInfoService';
import { ProxmoxGuestProtectionService } from './service/ProxmoxGuestProtectionService';
import { ProxmoxHealthService } from './service/ProxmoxHealthService';
import { ProxmoxCapacityService } from './service/ProxmoxCapacityService';
import { ProxmoxMaintenanceService } from './service/ProxmoxMaintenanceService';
import { ProxmoxOwnerNotifier } from './service/ProxmoxOwnerNotifier';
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

/** How long the inventory read from Proxmox is shared, unless configured. */
const DEFAULT_INVENTORY_CACHE_SECONDS = 10;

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
        auth: coreServices.auth,
        catalog: catalogServiceRef,
        config: coreServices.rootConfig,
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
        notifications: notificationService,
        permissions: coreServices.permissions,
        permissionsRegistry: coreServices.permissionsRegistry,
        scheduler: coreServices.scheduler,
      },
      async init({
        actionsRegistry,
        auditor,
        auth,
        catalog,
        config,
        httpAuth,
        httpRouter,
        logger,
        notifications,
        permissions,
        permissionsRegistry,
        scheduler,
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

        const details = new ProxmoxDetailsService({
          connections: connectionsService,
          logger,
        });
        const resources = new ProxmoxPermissionResources({ details, logger });
        const instances = connections.map(connection => ({
          title: connection.title,
          host: connectionHost(connection),
        }));
        // What Proxmox says is shared between callers for a moment.
        const cacheTtlMs =
          (config.getOptionalNumber('proxmox.inventory.cacheSeconds') ??
            DEFAULT_INVENTORY_CACHE_SECONDS) * 1000;
        const inventory = new ProxmoxInventoryService({
          instances,
          details,
          catalog,
          logger,
          cacheTtlMs,
        });

        // What forms offer to choose from, kept as long as the inventory.
        const choices = new ProxmoxChoicesService({
          instances,
          details,
          inventory,
          logger,
          cacheTtlMs,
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

        // Owners are told about their guests only where the config asks.
        const notify = config.getOptionalConfig('proxmox.notifications');
        const fallbackOwner = notify?.getOptionalString('fallbackOwner');
        const notifier = new ProxmoxOwnerNotifier({
          inventory,
          reports,
          notifications,
          auth,
          logger,
          // Fails the start on something that is no entity reference.
          fallbackOwner: fallbackOwner
            ? stringifyEntityRef(parseEntityRef(fallbackOwner))
            : undefined,
        });
        const staleBackups = notify?.getOptionalConfig('staleBackups');
        if (staleBackups) {
          await scheduler.scheduleTask({
            id: 'notify-stale-backups',
            ...readSchedulerServiceTaskScheduleDefinitionFromConfig(
              staleBackups.getConfig('schedule'),
            ),
            fn: async () => {
              const { notified, failed, unowned } =
                await notifier.notifyStaleBackups();
              logger.info(
                `Told ${notified} owner(s) about Proxmox guests without a recent backup; ${failed} could not be told, ${unowned} guest(s) have no owner`,
              );
            },
          });
        }

        // Includes the rules that modules add to the resource type.
        const permissionRules = permissionsRegistry.getPermissionRuleset(
          proxmoxPermissionResourceRef,
        );
        const actionDeps = { connections: connectionsService, logger };
        const audit = new ProxmoxAudit({
          auditor,
          logger,
          reads: config.getOptionalBoolean('proxmox.audit.reads'),
          readsRepeatMs:
            (config.getOptionalNumber('proxmox.audit.readsRepeatSeconds') ??
              300) * 1000,
        });
        registerProxmoxActions(actionsRegistry, {
          ...actionDeps,
          audit,
          // Whoever invokes an action that changes Proxmox needs its
          // permission; the connection's own rights are not theirs.
          authorize: createActionAuthorizer({
            permissions,
            resources,
            permissionRules,
            instanceOf: async connection =>
              (await clientFor(actionDeps, connection)).instance,
          }),
          // What an action did is to show in the lists at once.
          afterAction: () => {
            inventory.forget();
            choices.forget();
          },
          onDrain: notify?.getOptionalBoolean('drains')
            ? event => notifier.notifyDrain(event)
            : undefined,
        });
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
          audit,
          logger,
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
            audit,
            resources,
            permissionRules,
            inventory,
            reports,
            capacity,
            maintenance,
            choices,
          }),
        );
      },
    });
  },
});
