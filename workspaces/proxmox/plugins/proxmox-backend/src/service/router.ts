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

import { HttpAuthService } from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { NotFoundError } from '@backstage/errors';
import { CatalogService } from '@backstage/plugin-catalog-node';
import express from 'express';
import Router from 'express-promise-router';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';

/**
 * The read-only HTTP API of the plugin.
 *
 * Details are addressed by catalog entity and the entity is loaded with the
 * caller's credentials, so a user can only read the Proxmox objects of
 * entities the catalog lets them see.
 */
export function createRouter(options: {
  httpAuth: HttpAuthService;
  catalog: CatalogService;
  details: ProxmoxDetailsService;
}): express.Router {
  const { httpAuth, catalog, details } = options;
  const router = Router();

  router.get('/entities/:kind/:namespace/:name/details', async (req, res) => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const { kind, namespace, name } = req.params;
    const entityRef = stringifyEntityRef({ kind, namespace, name });

    const entity = await catalog.getEntityByRef(entityRef, { credentials });
    if (!entity) {
      throw new NotFoundError(`No entity "${entityRef}" was found`);
    }

    res.json(await details.getDetails(entity.metadata.annotations));
  });

  return router;
}
