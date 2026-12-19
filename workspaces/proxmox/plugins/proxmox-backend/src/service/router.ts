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
  BackstageCredentials,
  BackstageUserPrincipal,
  HttpAuthService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { InputError, NotAllowedError, NotFoundError } from '@backstage/errors';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';
import express from 'express';
import Router from 'express-promise-router';
import { ProxmoxDetailsService } from './ProxmoxDetailsService';
import { ProxmoxInventoryService } from './ProxmoxInventoryService';

/**
 * The read-only HTTP API of the plugin.
 *
 * Entity details are addressed by catalog entity and the entity is loaded
 * with the caller's credentials, so a user can only read the Proxmox objects
 * of entities the catalog lets them see.
 *
 * The inventory shows everything in all connections, whether the catalog
 * knows it or not, and is guarded by a permission of its own instead.
 */
export function createRouter(options: {
  httpAuth: HttpAuthService;
  permissions: PermissionsService;
  catalog: CatalogService;
  details: ProxmoxDetailsService;
  inventory: ProxmoxInventoryService;
}): express.Router {
  const { httpAuth, permissions, catalog, details, inventory } = options;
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

  /** Every inventory route starts here, before anything is read. */
  const authorizeInventory = async (
    req: express.Request,
  ): Promise<BackstageCredentials<BackstageUserPrincipal>> => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const [decision] = await permissions.authorize(
      [{ permission: proxmoxInventoryReadPermission }],
      { credentials },
    );
    if (decision.result !== AuthorizeResult.ALLOW) {
      throw new NotAllowedError(
        `You are not allowed to view the Proxmox inventory; it requires the "${proxmoxInventoryReadPermission.name}" permission`,
      );
    }
    return credentials;
  };

  router.get('/inventory', async (req, res) => {
    const credentials = await authorizeInventory(req);
    res.json(await inventory.getInventory(credentials));
  });

  router.get('/inventory/instances/:instance', async (req, res) => {
    const credentials = await authorizeInventory(req);
    const { instance } = req.params;
    res.json(
      await inventory.getDetails({ instance, kind: 'instance' }, credentials),
    );
  });

  router.get('/inventory/instances/:instance/nodes/:node', async (req, res) => {
    const credentials = await authorizeInventory(req);
    const { instance, node } = req.params;
    res.json(
      await inventory.getDetails({ instance, kind: 'node', node }, credentials),
    );
  });

  router.get(
    '/inventory/instances/:instance/guests/:vmid',
    async (req, res) => {
      const credentials = await authorizeInventory(req);
      const { instance, vmid } = req.params;
      if (!/^[1-9][0-9]*$/.test(vmid)) {
        throw new InputError(
          `The guest id must be a positive integer, but is "${vmid}"`,
        );
      }
      res.json(
        await inventory.getDetails(
          { instance, kind: 'guest', vmid: Number(vmid) },
          credentials,
        ),
      );
    },
  );

  return router;
}
