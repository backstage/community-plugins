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
  UserInfoService,
} from '@backstage/backend-plugin-api';
import { InputError, NotAllowedError, NotFoundError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { techRadarManagePermission } from '@backstage-community/plugin-tech-radar-common';
import express from 'express';
import Router from 'express-promise-router';
import { z } from 'zod';
import { RadarDataLoader } from './loader';

const radarIdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const radarWriteSchema = z.object({
  id: radarIdSchema,
  title: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  source: z.discriminatedUnion('type', [
    z.object({ type: z.literal('url'), url: z.string().url() }),
    z.object({
      type: z.literal('inline'),
      document: z.record(z.string(), z.unknown()),
    }),
  ]),
});

/**
 * The slice of the loader the router needs.
 */
export type RadarLoader = Pick<
  RadarDataLoader,
  | 'listRadars'
  | 'getRadar'
  | 'getRadarDefinition'
  | 'createRadar'
  | 'updateRadar'
  | 'deleteRadar'
>;

export async function createRouter({
  httpAuth,
  permissions,
  userInfo,
  loader,
}: {
  httpAuth: HttpAuthService;
  permissions: PermissionsService;
  userInfo: UserInfoService;
  loader: RadarLoader;
}): Promise<express.Router> {
  const router = Router();
  const parseJson = express.json({ limit: '2mb' });

  const authorizeManagement = async (req: express.Request) => {
    const credentials = await httpAuth.credentials(req, {
      allow: ['user'],
    });
    const [decision] = await permissions.authorize(
      [{ permission: techRadarManagePermission }],
      { credentials },
    );
    if (decision?.result !== AuthorizeResult.ALLOW) {
      throw new NotAllowedError('Not authorized to manage tech radars');
    }
    return credentials;
  };

  router.get('/v1/radars', async (req, res) => {
    await httpAuth.credentials(req, { allow: ['user', 'service'] });
    res.json(await loader.listRadars());
  });

  // Upstream compatibility: the legacy plugin served the configured radar at
  // GET /data. Serve the implicit "default" radar (or the only one) there.
  router.get('/data', async (req, res) => {
    await httpAuth.credentials(req, { allow: ['user', 'service'] });
    const radars = await loader.listRadars();
    const target =
      radars.find(r => r.id === 'default') ??
      (radars.length === 1 ? radars[0] : undefined);
    if (!target) {
      throw new NotFoundError(
        'GET /data requires exactly one radar or a radar with id "default"; use /v1/radars',
      );
    }
    res.json(await loader.getRadar(target.id));
  });

  router.get('/v1/radars/:radarId', async (req, res) => {
    await httpAuth.credentials(req, { allow: ['user', 'service'] });

    const parsed = radarIdSchema.safeParse(req.params.radarId);
    if (!parsed.success) {
      throw new InputError(`Invalid radar id: ${req.params.radarId}`);
    }

    res.json(await loader.getRadar(parsed.data));
  });

  router.get('/v1/radars/:radarId/definition', async (req, res) => {
    await authorizeManagement(req);

    const parsed = radarIdSchema.safeParse(req.params.radarId);
    if (!parsed.success) {
      throw new InputError(`Invalid radar id: ${req.params.radarId}`);
    }

    res.json(await loader.getRadarDefinition(parsed.data));
  });

  router.post('/v1/radars', parseJson, async (req, res) => {
    const credentials = await authorizeManagement(req);
    const writeInput = parseRadarWriteBody(req.body);
    await loader.createRadar(
      writeInput,
      (
        await userInfo.getUserInfo(credentials)
      ).userEntityRef,
    );
    res.status(201).json({
      id: writeInput.id,
      title: writeInput.title,
      description: writeInput.description,
      managedBy: 'database',
    });
  });

  router.put('/v1/radars/:radarId', parseJson, async (req, res) => {
    await authorizeManagement(req);
    const parsedId = radarIdSchema.safeParse(req.params.radarId);
    if (!parsedId.success) {
      throw new InputError(`Invalid radar id: ${req.params.radarId}`);
    }
    const writeInput = parseRadarWriteBody(req.body);
    await loader.updateRadar(parsedId.data, writeInput);
    res.json({
      id: writeInput.id,
      title: writeInput.title,
      description: writeInput.description,
      managedBy: 'database',
    });
  });

  router.delete('/v1/radars/:radarId', async (req, res) => {
    await authorizeManagement(req);

    const parsedId = radarIdSchema.safeParse(req.params.radarId);
    if (!parsedId.success) {
      throw new InputError(`Invalid radar id: ${req.params.radarId}`);
    }

    await loader.deleteRadar(parsedId.data);
    res.status(204).end();
  });

  return router;
}

function parseRadarWriteBody(body: unknown) {
  const parsed = radarWriteSchema.safeParse(body);
  if (!parsed.success) {
    throw new InputError(parsed.error.issues[0].message);
  }
  return parsed.data;
}
