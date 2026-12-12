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

import type {
  HttpAuthService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { argocdViewPermission } from '@backstage-community/plugin-argocd-common';
import express from 'express';
import Router from 'express-promise-router';

import { FixtureArgoCDService } from './argoCDService';

/**
 * Mirrors `@backstage-community/plugin-argocd-backend` createRouter routes
 * against FixtureArgoCDService so the FE talks to discovery → :7007 instead of
 * in-browser mocks.
 */
export async function createFixtureArgoCDRouter(options: {
  httpAuth: HttpAuthService;
  permissions: PermissionsService;
  service?: FixtureArgoCDService;
}): Promise<express.Router> {
  const { httpAuth, permissions } = options;
  const service = options.service ?? new FixtureArgoCDService();

  const router = Router();
  router.use(express.json());

  router.use(async (req, res, next) => {
    try {
      const credentials = await httpAuth.credentials(req);
      const decision = (
        await permissions.authorize([{ permission: argocdViewPermission }], {
          credentials,
        })
      )[0];
      if (decision.result === AuthorizeResult.DENY) {
        return res.status(403).json({
          error: 'Unauthorized, please ensure you have the correct permissions',
        });
      }
      return next();
    } catch (error) {
      return next(error);
    }
  });

  router.get('/check', (_req, res) => {
    res.send('OK');
  });

  router.get('/find/name/:appName', async (req, res) => {
    const { appName } = req.params;
    const { project, appNamespace, expand } = req.query;
    res.send(
      await service.findApplications({
        appName,
        project: project as string | undefined,
        appNamespace: appNamespace as string | undefined,
        expand: expand as string | undefined,
      }),
    );
  });

  router.get(
    '/argoInstance/:instanceName/applications/selector/:selector',
    async (req, res) => {
      const { instanceName, selector } = req.params;
      const { project, appNamespace } = req.query;
      const result = await service.listArgoApps(instanceName, {
        selector,
        project: project as string | undefined,
        appNamespace: appNamespace as string | undefined,
      });
      return res.json(result);
    },
  );

  router.get(
    '/argoInstance/:instanceName/applications/:appName',
    async (req, res) => {
      const { instanceName, appName } = req.params;
      const { appNamespace, project } = req.query;
      const result = await service.getApplication(instanceName, {
        appName,
        appNamespace: appNamespace as string | undefined,
        project: project as string | undefined,
      });
      return res.json(result);
    },
  );

  router.get(
    '/argoInstance/:instanceName/applications/name/:appName/revisions/:revisionID/metadata',
    async (req, res) => {
      const { instanceName, appName, revisionID } = req.params;
      const { appNamespace, sourceIndex } = req.query;
      const result = await service.getRevisionDetails(
        instanceName,
        appName,
        revisionID,
        {
          appNamespace: appNamespace as string | undefined,
          sourceIndex: sourceIndex as string | undefined,
        },
      );
      return res.json(result);
    },
  );

  return router;
}
