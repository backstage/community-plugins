/*
 * Copyright 2024 The Backstage Authors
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
import { CatalogClient } from '@backstage/catalog-client';
import { scaffolderActionsExtensionPoint } from '@backstage/plugin-scaffolder-node';
import { createKubernetesNamespaceAction } from './actions';
import { readKubernetesNamespaceSettings } from './config';

/**
 * @public
 */
export const scaffolderModuleKubernetesAction = createBackendModule({
  moduleId: 'scaffolder-backend-kubernetes',
  pluginId: 'scaffolder',
  register(env) {
    env.registerInit({
      deps: {
        scaffolder: scaffolderActionsExtensionPoint,
        discovery: coreServices.discovery,
        auth: coreServices.auth,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
      },
      async init({ scaffolder, discovery, auth, config, logger }) {
        const catalogClient = new CatalogClient({
          discoveryApi: discovery,
        });
        const settings = readKubernetesNamespaceSettings(config);
        if (settings.configError) {
          logger.error(settings.configError);
        }
        if (settings.configWarning) {
          logger.warn(settings.configWarning);
        }

        scaffolder.addActions(
          createKubernetesNamespaceAction(catalogClient, { auth, settings }),
        );
      },
    });
  },
});
