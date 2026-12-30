/*
 * Copyright 2022 The Backstage Authors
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
  DatabaseService,
  DiscoveryService,
  HttpAuthService,
  PermissionsService,
  readSchedulerServiceTaskScheduleDefinitionFromConfig,
  SchedulerService,
  SchedulerServiceTaskScheduleDefinition,
  UrlReaderService,
} from '@backstage/backend-plugin-api';
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import express from 'express';
import { createOpenApiRouter } from '../schema/openapi';
import { LinguistBackendApi } from '../api';
import { LinguistBackendDatabase } from '../db';
import { HumanDuration, JsonObject } from '@backstage/types';
import { CatalogClient } from '@backstage/catalog-client';
import { LinguistBackendClient } from '../api/LinguistBackendClient';
import { Config } from '@backstage/config';
import { AuthService, LoggerService } from '@backstage/backend-plugin-api';
import { MiddlewareFactory } from '@backstage/backend-defaults/rootHttpRouter';
import { InputError, NotAllowedError, NotFoundError } from '@backstage/errors';
import {
  AuthorizeResult,
  BasicPermission,
  ResourcePermission,
} from '@backstage/plugin-permission-common';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { DateTime } from 'luxon';
import {
  linguistReadPermission,
  linguistProcessPermission,
  linguistAdminReadPermission,
  linguistEntityRefreshPermission,
} from '@backstage-community/plugin-linguist-common';
import { buildAdminConfig, readTaskStatus } from './adminStatus';

/**
 * @internal
 * */
export interface RouterOptions {
  linguistBackendApi?: LinguistBackendApi;
  logger: LoggerService;
  reader: UrlReaderService;
  database: DatabaseService;
  discovery: DiscoveryService;
  config: Config;
  auth: AuthService;
  scheduler?: SchedulerService;
  actionsRegistry?: ActionsRegistryService;
  permissions?: PermissionsService;
  httpAuth?: HttpAuthService;
}

/**
 * @internal
 * */
export async function createRouter(
  routerOptions: RouterOptions,
): Promise<express.Router> {
  const {
    logger,
    reader,
    database,
    discovery,
    scheduler,
    auth,
    config,
    httpAuth,
    permissions,
  } = routerOptions;

  let schedule: SchedulerServiceTaskScheduleDefinition | undefined;
  if (config.has('linguist.schedule')) {
    schedule = readSchedulerServiceTaskScheduleDefinitionFromConfig(
      config.getConfig('linguist.schedule'),
    );
  }
  const batchSize = config.getOptionalNumber('linguist.batchSize');
  const useSourceLocation =
    config.getOptionalBoolean('linguist.useSourceLocation') ?? false;
  const age = config.getOptional<JsonObject>('linguist.age') as
    | HumanDuration
    | undefined;
  const kind = config.getOptionalStringArray('linguist.kind');
  const linguistJsOptions = config.getOptional(
    'linguist.linguistJsOptions',
  ) as Record<string, unknown>;

  const linguistBackendStore = await LinguistBackendDatabase.create(
    await database.getClient(),
  );

  const catalogClient = new CatalogClient({ discoveryApi: discovery });

  const linguistBackendClient =
    routerOptions.linguistBackendApi ||
    new LinguistBackendClient(
      logger,
      linguistBackendStore,
      reader,
      auth,
      catalogClient,
      age,
      batchSize,
      useSourceLocation,
      kind,
      linguistJsOptions,
    );

  routerOptions.actionsRegistry?.register({
    name: 'get-entity-languages',
    title: 'Get Entity Languages',
    description:
      'Returns the language breakdown for a catalog entity, including language names, percentages, bytes, and types',
    attributes: { readOnly: true, idempotent: true, destructive: false },
    visibilityPermission: linguistReadPermission,
    schema: {
      input: z =>
        z.object({
          entityRef: z
            .string()
            .describe('The entity ref, e.g. component:default/my-service'),
        }),
      output: z =>
        z.object({
          languageCount: z.number(),
          totalBytes: z.number(),
          processedDate: z.string(),
          breakdown: z.array(
            z.object({
              name: z.string(),
              percentage: z.number(),
              bytes: z.number(),
              type: z.enum(['programming', 'data', 'markup', 'prose']),
              color: z.string().optional(),
            }),
          ),
        }),
    },
    action: async ({ input, credentials }) => {
      if (routerOptions.permissions) {
        const decision = await routerOptions.permissions.authorize(
          [{ permission: linguistReadPermission }],
          { credentials },
        );
        if (decision[0].result !== AuthorizeResult.ALLOW) {
          throw new NotAllowedError('Unauthorized');
        }
      }
      const languages = await linguistBackendClient.getEntityLanguages(
        input.entityRef,
      );
      return { output: languages };
    },
  });

  routerOptions.actionsRegistry?.register({
    name: 'process-entities',
    title: 'Process Entities',
    description:
      'Triggers Linguist processing for all pending and stale entities',
    attributes: { readOnly: false, idempotent: false, destructive: false },
    visibilityPermission: linguistProcessPermission,
    schema: {
      input: z => z.object({}),
      output: z => z.object({}),
    },
    action: async ({ credentials }) => {
      if (routerOptions.permissions) {
        const decision = await routerOptions.permissions.authorize(
          [{ permission: linguistProcessPermission }],
          { credentials },
        );
        if (decision[0].result !== AuthorizeResult.ALLOW) {
          throw new NotAllowedError('Unauthorized');
        }
      }
      await linguistBackendClient.processEntities();
      return { output: {} };
    },
  });

  if (scheduler && schedule) {
    logger.info(
      `Scheduling processing of entities with: ${JSON.stringify(schedule)}`,
    );
    await scheduler.scheduleTask({
      id: 'linguist_process_entities',
      frequency: schedule.frequency,
      timeout: schedule.timeout,
      initialDelay: schedule.initialDelay,
      scope: schedule.scope,
      fn: async () => {
        await linguistBackendClient.processEntities();
      },
    });
  }

  const staleBefore = () =>
    age ? DateTime.now().minus(age).toJSDate() : undefined;

  // Admin routes fail closed: no permissions/httpAuth wiring => 403.
  const authorizeAdmin = async (
    req: Parameters<HttpAuthService['credentials']>[0],
    permission: BasicPermission | ResourcePermission,
    resourceRef?: string,
  ) => {
    if (!permissions || !httpAuth) {
      throw new NotAllowedError('Unauthorized');
    }
    const credentials = await httpAuth.credentials(req);
    const [decision] = await permissions.authorize(
      [
        resourceRef
          ? { permission: permission as ResourcePermission, resourceRef }
          : { permission: permission as BasicPermission },
      ],
      { credentials },
    );
    if (decision.result !== AuthorizeResult.ALLOW) {
      throw new NotAllowedError('Unauthorized');
    }
  };

  const adminConfig = buildAdminConfig({
    schedule,
    batchSize,
    useSourceLocation,
    age,
    kind,
    linguistJsOptions,
  });

  const apiRouter = await createOpenApiRouter();

  apiRouter.get('/health', (_, response) => {
    response.send({ status: 'ok' });
  });

  /**
   * /entity-languages?entityRef=component:default/my-component
   */
  apiRouter.get('/entity-languages', async (req, res) => {
    const { entityRef: entityRef } = req.query;

    if (!entityRef) {
      throw new Error('No entityRef was provided');
    }

    const entityLanguages = await linguistBackendClient.getEntityLanguages(
      entityRef as string,
    );
    res.status(200).json(entityLanguages);
  });

  apiRouter.get('/admin/status', async (req, res) => {
    await authorizeAdmin(req, linguistAdminReadPermission);
    const [task, counts] = await Promise.all([
      readTaskStatus({
        discovery,
        auth,
        logger,
        scheduled: Boolean(scheduler && schedule),
      }),
      linguistBackendStore.getEntityCounts(staleBefore()),
    ]);
    res.status(200).json({ config: adminConfig, task, counts });
  });

  apiRouter.get('/admin/entities', async (req, res) => {
    await authorizeAdmin(req, linguistAdminReadPermission);
    const { offset, limit, state, search } = req.query;
    const page = await linguistBackendStore.listEntities({
      offset: offset ?? 0,
      limit: Math.min(limit ?? 25, 100),
      state,
      search: search || undefined,
      staleBefore: staleBefore(),
    });
    res.status(200).json(page);
  });

  apiRouter.post('/admin/entities/refresh', async (req, res) => {
    let entityRef: string;
    try {
      entityRef = stringifyEntityRef(parseEntityRef(req.body.entityRef));
    } catch {
      throw new InputError('Invalid entityRef');
    }
    // Authorize before lookup so 404 vs 403 cannot be used to probe entities.
    await authorizeAdmin(req, linguistEntityRefreshPermission, entityRef);
    const updated = await linguistBackendStore.markEntityUnprocessed(entityRef);
    if (!updated) {
      throw new NotFoundError('Entity is not tracked by Linguist');
    }
    res.status(202).json({ entityRef, state: 'pending' });
  });

  const middleware = MiddlewareFactory.create({ logger, config });
  apiRouter.use(middleware.error());

  return apiRouter;
}
