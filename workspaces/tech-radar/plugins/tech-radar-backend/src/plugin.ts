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
  resolvePackagePath,
} from '@backstage/backend-plugin-api';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { techRadarManagePermission } from '@backstage-community/plugin-tech-radar-common';
import { RadarDataLoader } from './loader';
import { readCacheTtl, readRadarDefinitions } from './config';
import { RadarStore } from './store';
import { createRouter } from './router';

/**
 * tech-radar backend plugin.
 *
 * Serves radar data aggregated from the configured sources at
 * `GET /v1/radars` and `GET /v1/radars/:radarId`.
 *
 * @public
 */
export const techRadarPlugin = createBackendPlugin({
  pluginId: 'tech-radar',
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        cache: coreServices.cache,
        urlReader: coreServices.urlReader,
        discovery: coreServices.discovery,
        catalog: catalogServiceRef,
        auth: coreServices.auth,
        httpAuth: coreServices.httpAuth,
        userInfo: coreServices.userInfo,
        httpRouter: coreServices.httpRouter,
        database: coreServices.database,
        permissions: coreServices.permissions,
        permissionsRegistry: coreServices.permissionsRegistry,
      },
      async init({
        config,
        logger,
        cache,
        urlReader,
        discovery,
        catalog,
        auth,
        httpAuth,
        userInfo,
        httpRouter,
        database,
        permissions,
        permissionsRegistry,
      }) {
        permissionsRegistry.addPermissions([techRadarManagePermission]);

        const dbClient = await database.getClient();
        if (!database.migrations?.skip) {
          await dbClient.migrate.latest({
            directory: resolvePackagePath(
              '@backstage-community/plugin-tech-radar-backend',
              'migrations',
            ),
          });
          logger.info('tech-radar database migrations applied');
        }

        const definitions = readRadarDefinitions(config);
        logger.info(
          `tech-radar loaded ${
            definitions.radars.length
          } config-defined radar(s): ${
            definitions.radars.map(r => r.id).join(', ') || 'none'
          }`,
        );

        const loader = RadarDataLoader.create({
          definitions,
          store: RadarStore.create(dbClient as never),
          cache,
          cacheTtlMs: readCacheTtl(config),
          urlReader,
          discovery,
          catalog,
          auth,
          logger,
        });

        httpRouter.use(
          await createRouter({
            httpAuth,
            permissions,
            userInfo,
            loader,
          }),
        );
      },
    });
  },
});
