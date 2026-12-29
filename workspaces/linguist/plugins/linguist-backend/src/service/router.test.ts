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

import express from 'express';
import { Knex } from 'knex';
import { v4 as uuid } from 'uuid';
import { LinguistBackendDatabase } from '../db';
import request from 'supertest';
import { Server } from 'http';
import { createRouter } from './router';
import { wrapServer } from '@backstage/backend-openapi-test-utils';
import { LinguistBackendApi } from '../api';
import {
  mockCredentials,
  mockServices,
  TestDatabases,
} from '@backstage/backend-test-utils';
import {
  linguistReadPermission,
  linguistProcessPermission,
  linguistAdminReadPermission,
  linguistEntityRefreshPermission,
} from '@backstage-community/plugin-linguist-common';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  PermissionsService,
  UrlReaderService,
} from '@backstage/backend-plugin-api';

const mockUrlReader: UrlReaderService = {
  readUrl: url =>
    Promise.resolve({
      buffer: async () => Buffer.from(url),
      etag: 'buffer',
      stream: jest.fn(),
    }),
  readTree: jest.fn(),
  search: jest.fn(),
};

const databases = TestDatabases.create();

describe('createRouter', () => {
  const linguistBackendApi: jest.Mocked<LinguistBackendApi> =
    {} as jest.Mocked<LinguistBackendApi>;
  let app: express.Express | Server;

  describe('GET /health', () => {
    beforeEach(() => {
      jest.resetAllMocks();
    });
    beforeAll(async () => {
      const knex = await databases.init('SQLITE_3');
      const getClient = jest.fn(async () => knex);
      const router = await createRouter({
        linguistBackendApi: linguistBackendApi,
        discovery: mockServices.discovery.mock(),
        database: mockServices.database.mock({ getClient }),
        reader: mockUrlReader,
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig(),
        auth: mockServices.auth(),
      });
      app = await wrapServer(express().use(router));
    });
    it('returns ok', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toEqual(200);
      expect(response.body).toEqual({ status: 'ok' });
    });
  });

  describe('actions registry', () => {
    const mockActionsRegistry = { register: jest.fn() };
    const actionsApi: jest.Mocked<LinguistBackendApi> =
      {} as jest.Mocked<LinguistBackendApi>;
    const mockPermissions: jest.Mocked<PermissionsService> = {
      authorize: jest.fn(),
    } as unknown as jest.Mocked<PermissionsService>;

    beforeAll(async () => {
      const knex = await databases.init('SQLITE_3');
      const getClient = jest.fn(async () => knex);
      await createRouter({
        linguistBackendApi: actionsApi,
        discovery: mockServices.discovery.mock(),
        database: mockServices.database.mock({ getClient }),
        reader: mockUrlReader,
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig(),
        auth: mockServices.auth(),
        actionsRegistry: mockActionsRegistry as any,
        permissions: mockPermissions,
      });
    });

    it('registers the get-entity-languages action', () => {
      const reg = mockActionsRegistry.register.mock.calls.find(
        (c: any[]) => c[0].name === 'get-entity-languages',
      )?.[0];
      expect(reg).toBeDefined();
      expect(reg.title).toBe('Get Entity Languages');
      expect(reg.attributes).toEqual({
        readOnly: true,
        idempotent: true,
        destructive: false,
      });
      expect(reg.visibilityPermission).toBe(linguistReadPermission);
    });

    it('registers the process-entities action', () => {
      const reg = mockActionsRegistry.register.mock.calls.find(
        (c: any[]) => c[0].name === 'process-entities',
      )?.[0];
      expect(reg).toBeDefined();
      expect(reg.title).toBe('Process Entities');
      expect(reg.attributes).toEqual({
        readOnly: false,
        idempotent: false,
        destructive: false,
      });
      expect(reg.visibilityPermission).toBe(linguistProcessPermission);
    });

    it('get-entity-languages action calls getEntityLanguages when authorized', async () => {
      const mockLanguages = {
        languageCount: 2,
        totalBytes: 1000,
        processedDate: '2026-01-01T00:00:00Z',
        breakdown: [
          {
            name: 'TypeScript',
            percentage: 80,
            bytes: 800,
            type: 'programming' as const,
            color: '#3178c6',
          },
          {
            name: 'JavaScript',
            percentage: 20,
            bytes: 200,
            type: 'programming' as const,
            color: '#f1e05a',
          },
        ],
      };
      actionsApi.getEntityLanguages = jest
        .fn()
        .mockResolvedValue(mockLanguages);
      mockPermissions.authorize.mockResolvedValueOnce([
        { result: AuthorizeResult.ALLOW },
      ]);

      const reg = mockActionsRegistry.register.mock.calls.find(
        (c: any[]) => c[0].name === 'get-entity-languages',
      )?.[0];

      const result = await reg.action({
        input: { entityRef: 'component:default/my-service' },
        credentials: mockCredentials.user(),
        logger: mockServices.logger.mock(),
      });

      expect(mockPermissions.authorize).toHaveBeenCalledWith(
        [{ permission: linguistReadPermission }],
        { credentials: mockCredentials.user() },
      );
      expect(actionsApi.getEntityLanguages).toHaveBeenCalledWith(
        'component:default/my-service',
      );
      expect(result.output).toEqual(mockLanguages);
    });

    it('get-entity-languages action throws when not allowed', async () => {
      mockPermissions.authorize.mockResolvedValueOnce([
        { result: AuthorizeResult.DENY },
      ]);

      const reg = mockActionsRegistry.register.mock.calls.find(
        (c: any[]) => c[0].name === 'get-entity-languages',
      )?.[0];

      await expect(
        reg.action({
          input: { entityRef: 'component:default/my-service' },
          credentials: mockCredentials.user(),
          logger: mockServices.logger.mock(),
        }),
      ).rejects.toThrow('Unauthorized');
    });

    it('process-entities action calls processEntities when authorized', async () => {
      actionsApi.processEntities = jest.fn().mockResolvedValue(undefined);
      mockPermissions.authorize.mockResolvedValueOnce([
        { result: AuthorizeResult.ALLOW },
      ]);

      const reg = mockActionsRegistry.register.mock.calls.find(
        (c: any[]) => c[0].name === 'process-entities',
      )?.[0];

      const result = await reg.action({
        input: {},
        credentials: mockCredentials.user(),
        logger: mockServices.logger.mock(),
      });

      expect(mockPermissions.authorize).toHaveBeenCalledWith(
        [{ permission: linguistProcessPermission }],
        { credentials: mockCredentials.user() },
      );
      expect(actionsApi.processEntities).toHaveBeenCalled();
      expect(result.output).toEqual({});
    });

    it('process-entities action throws when not allowed', async () => {
      mockPermissions.authorize.mockResolvedValueOnce([
        { result: AuthorizeResult.DENY },
      ]);

      const reg = mockActionsRegistry.register.mock.calls.find(
        (c: any[]) => c[0].name === 'process-entities',
      )?.[0];

      await expect(
        reg.action({
          input: {},
          credentials: mockCredentials.user(),
          logger: mockServices.logger.mock(),
        }),
      ).rejects.toThrow('Unauthorized');
    });
  });
  describe('admin endpoints', () => {
    let knex: Knex;
    const authorize = jest.fn();
    const permissions = {
      authorize,
      authorizeConditional: jest.fn(),
    } as unknown as PermissionsService;
    const allow = () =>
      authorize.mockResolvedValue([{ result: AuthorizeResult.ALLOW }]);
    const deny = () =>
      authorize.mockResolvedValue([{ result: AuthorizeResult.DENY }]);

    const build = async (
      opts: { withPermissions?: boolean; withHttpAuth?: boolean } = {},
    ) => {
      const router = await createRouter({
        linguistBackendApi,
        discovery: mockServices.discovery.mock(),
        database: mockServices.database.mock({ getClient: async () => knex }),
        reader: mockUrlReader,
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig({
          data: { linguist: { age: { days: 30 }, batchSize: 5 } },
        }),
        auth: mockServices.auth(),
        httpAuth:
          opts.withHttpAuth === false ? undefined : mockServices.httpAuth(),
        permissions: opts.withPermissions === false ? undefined : permissions,
      });
      return wrapServer(express().use(router));
    };

    beforeAll(async () => {
      knex = await databases.init('SQLITE_3');
      // Ensure the schema exists before seeding
      await LinguistBackendDatabase.create(knex);
    });

    beforeEach(async () => {
      authorize.mockReset();
      await knex('entity_result').delete();
      await knex('entity_result').insert([
        {
          id: uuid(),
          entity_ref: 'component:default/a',
          languages: JSON.stringify({
            languageCount: 1,
            totalBytes: 10,
            processedDate: new Date().toISOString(),
            breakdown: [
              {
                name: 'TypeScript',
                percentage: 100,
                bytes: 10,
                type: 'programming',
              },
            ],
          }),
          processed_date: new Date(),
        },
        { id: uuid(), entity_ref: 'component:default/b' },
      ]);
    });

    it('GET /admin/status returns allowlisted config, task and counts', async () => {
      allow();
      const adminApp = await build();
      const res = await request(adminApp)
        .get('/admin/status')
        .set('Authorization', mockCredentials.user.header());
      expect(res.status).toBe(200);
      expect(Object.keys(res.body).sort()).toEqual([
        'config',
        'counts',
        'task',
      ]);
      expect(res.body.config).toMatchObject({
        batchSize: 5,
        age: { days: 30 },
      });
      expect(res.body.task).toMatchObject({ scheduled: false, status: null });
      expect(res.body.counts).toEqual({
        total: 2,
        processed: 1,
        pending: 1,
        stale: 0,
      });
      expect(authorize).toHaveBeenCalledWith(
        [{ permission: linguistAdminReadPermission }],
        expect.anything(),
      );
    });

    it('GET /admin/entities pages and only returns DTO fields', async () => {
      allow();
      const adminApp = await build();
      const res = await request(adminApp)
        .get('/admin/entities?offset=0&limit=1&state=pending')
        .set('Authorization', mockCredentials.user.header());
      expect(res.status).toBe(200);
      expect(res.body.totalCount).toBe(1);
      expect(res.body.items).toEqual([
        {
          entityRef: 'component:default/b',
          state: 'pending',
          processedDate: null,
          languages: [],
        },
      ]);
    });

    it('rejects invalid query input with 400', async () => {
      allow();
      const adminApp = await build();
      for (const q of [
        'limit=101',
        'limit=abc',
        'offset=-1',
        'state=bogus',
        `search=${'x'.repeat(201)}`,
      ]) {
        const res = await request(adminApp)
          .get(`/admin/entities?${q}`)
          .set('Authorization', mockCredentials.user.header());
        expect(res.status).toBe(400);
      }
    });

    it('denies admin reads when not allowed or when permissions are absent', async () => {
      deny();
      const adminApp = await build();
      for (const path of ['/admin/status', '/admin/entities']) {
        const res = await request(adminApp)
          .get(path)
          .set('Authorization', mockCredentials.user.header());
        expect(res.status).toBe(403);
      }
      const noPerms = await build({ withPermissions: false });
      const res = await request(noPerms)
        .get('/admin/status')
        .set('Authorization', mockCredentials.user.header());
      expect(res.status).toBe(403);
    });

    it('fails closed when wiring is absent or the caller is unauthenticated', async () => {
      allow();
      const routes = [
        ['get', '/admin/status'],
        ['get', '/admin/entities'],
        ['post', '/admin/entities/refresh'],
      ] as const;
      const body = { entityRef: 'component:default/a' };

      for (const opts of [
        { withPermissions: false },
        { withHttpAuth: false },
      ]) {
        const adminApp = await build(opts);
        for (const [method, path] of routes) {
          const res = await request(adminApp)
            [method](path)
            .set('Authorization', mockCredentials.user.header())
            .send(method === 'post' ? body : undefined);
          expect(res.status).toBe(403);
        }
      }

      const adminApp = await build();
      authorize.mockClear();
      for (const [method, path] of routes) {
        const res = await request(adminApp)
          [method](path)
          .send(method === 'post' ? body : undefined);
        // real httpAuth answers 401; the mock throws InputError (400)
        expect([400, 401]).toContain(res.status);
      }
      expect(authorize).not.toHaveBeenCalled();
      const row = await knex('entity_result')
        .where({ entity_ref: 'component:default/a' })
        .first();
      expect(row.processed_date).not.toBeNull();
    });

    it('allows a service principal that is permitted to read status', async () => {
      allow();
      const adminApp = await build();
      const res = await request(adminApp)
        .get('/admin/status')
        .set('Authorization', mockCredentials.service.header());
      expect(res.status).toBe(200);
    });

    it('POST /admin/entities/refresh authorizes per entity before lookup', async () => {
      const adminApp = await build();

      deny();
      const unknownDenied = await request(adminApp)
        .post('/admin/entities/refresh')
        .set('Authorization', mockCredentials.user.header())
        .send({ entityRef: 'component:default/does-not-exist' });
      expect(unknownDenied.status).toBe(403);
      expect(authorize).toHaveBeenCalledWith(
        [
          {
            permission: linguistEntityRefreshPermission,
            resourceRef: 'component:default/does-not-exist',
          },
        ],
        expect.anything(),
      );

      allow();
      const unknown = await request(adminApp)
        .post('/admin/entities/refresh')
        .set('Authorization', mockCredentials.user.header())
        .send({ entityRef: 'component:default/does-not-exist' });
      expect(unknown.status).toBe(404);

      const malformed = await request(adminApp)
        .post('/admin/entities/refresh')
        .set('Authorization', mockCredentials.user.header())
        .send({ entityRef: 'not a ref' });
      expect(malformed.status).toBe(400);

      const ok = await request(adminApp)
        .post('/admin/entities/refresh')
        .set('Authorization', mockCredentials.user.header())
        .send({ entityRef: 'Component:default/a' });
      expect(ok.status).toBe(202);
      expect(ok.body).toEqual({
        entityRef: 'component:default/a',
        state: 'pending',
      });
      const row = await knex('entity_result')
        .where({ entity_ref: 'component:default/a' })
        .first();
      expect(row.processed_date).toBeNull();
      expect(row.languages).not.toBeNull();
    });
  });
});
