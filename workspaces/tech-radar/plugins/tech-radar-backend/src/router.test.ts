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
  mockCredentials,
  mockErrorHandler,
  mockServices,
} from '@backstage/backend-test-utils';
import { NotFoundError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { techRadarManagePermission } from '@backstage-community/plugin-tech-radar-common';
import express from 'express';
import request from 'supertest';
import { createRouter, type RadarLoader } from './router';

const summaries = [
  { id: 'main', title: 'Main Radar' },
  { id: 'internal', title: 'Internal Radar' },
];

const radar = {
  id: 'main',
  title: 'Main Radar',
  quadrants: [{ id: 'languages', name: 'Languages' }],
  rings: [{ id: 'use', name: 'Use', color: '#1db954' }],
  entries: [],
};

function makeLoader(overrides?: Partial<RadarLoader>): RadarLoader {
  return {
    listRadars: jest.fn().mockResolvedValue(summaries),
    getRadar: jest.fn().mockResolvedValue(radar),
    getRadarDefinition: jest.fn().mockResolvedValue({
      id: 'main',
      title: 'Main Radar',
      source: { type: 'url', url: 'https://example.com/radar.json' },
    }),
    createRadar: jest.fn().mockResolvedValue(summaries[0]),
    updateRadar: jest.fn().mockResolvedValue(summaries[0]),
    deleteRadar: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

async function makeApp(
  loader: RadarLoader,
  result: AuthorizeResult.ALLOW | AuthorizeResult.DENY = AuthorizeResult.ALLOW,
) {
  const credentials = mockCredentials.user();
  const permissions = mockServices.permissions.mock({
    authorize: async requests => requests.map(() => ({ result })),
  });
  const router = await createRouter({
    httpAuth: mockServices.httpAuth({ defaultCredentials: credentials }),
    userInfo: mockServices.userInfo(),
    permissions,
    loader,
  });
  const app = express();
  app.use(express.json());
  app.use(router);
  app.use(mockErrorHandler());
  return { app, permissions, credentials };
}

describe('createRouter', () => {
  it('lists all radars', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    const response = await request(app).get('/v1/radars').expect(200);

    expect(response.body).toEqual(summaries);
    expect(loader.listRadars).toHaveBeenCalledTimes(1);
  });

  it('returns a radar by id', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    const response = await request(app).get('/v1/radars/main').expect(200);

    expect(response.body).toEqual(radar);
    expect(loader.getRadar).toHaveBeenCalledWith('main');
  });

  it('rejects invalid radar ids with 400', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    await request(app).get('/v1/radars/not%20a%20valid%20id').expect(400);

    expect(loader.getRadar).not.toHaveBeenCalled();
  });

  it('propagates NotFoundError for unknown radar ids', async () => {
    const loader = makeLoader({
      getRadar: jest
        .fn()
        .mockRejectedValue(new NotFoundError('No radar found with id "nope"')),
    });
    const { app } = await makeApp(loader);

    const response = await request(app).get('/v1/radars/nope').expect(404);

    expect(response.body).toMatchObject({ error: { name: 'NotFoundError' } });
  });

  it('rejects requests without credentials', async () => {
    const httpAuth = mockServices.httpAuth({
      defaultCredentials: mockCredentials.none(),
    });
    const router = await createRouter({
      httpAuth,
      permissions: mockServices.permissions(),
      userInfo: mockServices.userInfo.mock(),
      loader: makeLoader(),
    });
    const app = express();
    app.use(router);
    app.use(mockErrorHandler());

    const response = await request(app).get('/v1/radars');

    expect(response.status).toBe(401);
  });

  it('allows service credentials to browse but not to manage radars', async () => {
    const loader = makeLoader();
    const router = await createRouter({
      httpAuth: mockServices.httpAuth({
        defaultCredentials: mockCredentials.service(),
      }),
      permissions: mockServices.permissions(),
      userInfo: mockServices.userInfo(),
      loader,
    });
    const app = express();
    app.use(router);
    app.use(mockErrorHandler());

    await request(app).get('/v1/radars').expect(200);
    await request(app).delete('/v1/radars/main').expect(403);
    expect(loader.deleteRadar).not.toHaveBeenCalled();
  });

  it('allows browsing without management permission', async () => {
    const { app, permissions } = await makeApp(
      makeLoader(),
      AuthorizeResult.DENY,
    );

    await request(app).get('/v1/radars').expect(200);
    await request(app).get('/v1/radars/main').expect(200);
    expect(permissions.authorize).not.toHaveBeenCalled();
  });

  it.each([
    {
      method: 'get',
      path: '/v1/radars/main/definition',
      operation: 'getRadarDefinition',
    },
    { method: 'post', path: '/v1/radars', operation: 'createRadar' },
    { method: 'put', path: '/v1/radars/main', operation: 'updateRadar' },
    { method: 'delete', path: '/v1/radars/main', operation: 'deleteRadar' },
  ] as const)(
    'denies $method $path without management permission',
    async ({ method, path, operation }) => {
      const loader = makeLoader();
      const { app, permissions, credentials } = await makeApp(
        loader,
        AuthorizeResult.DENY,
      );

      await request(app)[method](path).expect(403);

      expect(permissions.authorize).toHaveBeenCalledWith(
        [{ permission: techRadarManagePermission }],
        { credentials },
      );
      expect(loader[operation]).not.toHaveBeenCalled();
    },
  );

  it('returns the radar definition with management permission', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    await request(app).get('/v1/radars/main/definition').expect(200);
    expect(loader.getRadarDefinition).toHaveBeenCalledWith('main');
  });

  it('creates a radar', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    const response = await request(app)
      .post('/v1/radars')
      .send({
        id: 'team-radar',
        title: 'Team Radar',
        description: 'From the UI',
        source: { type: 'url', url: 'https://example.com/team.json' },
      })
      .expect(201);

    expect(response.body).toMatchObject({ id: 'team-radar' });
    expect(loader.createRadar).toHaveBeenCalledWith(
      {
        id: 'team-radar',
        title: 'Team Radar',
        description: 'From the UI',
        source: { type: 'url', url: 'https://example.com/team.json' },
      },
      expect.any(String),
    );
  });

  it('updates a radar', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    await request(app)
      .put('/v1/radars/team-radar')
      .send({
        id: 'team-radar',
        title: 'Renamed',
        source: { type: 'inline', document: { quadrants: [] } },
      })
      .expect(200);

    expect(loader.updateRadar).toHaveBeenCalledWith(
      'team-radar',
      expect.objectContaining({ title: 'Renamed' }),
    );
  });

  it('rejects invalid radar payloads with 400', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    await request(app)
      .post('/v1/radars')
      .send({ id: 'Bad Id', title: 'Nope' })
      .expect(400);

    await request(app)
      .post('/v1/radars')
      .send({ id: 'ok-id', title: 'Nope', source: { type: 'inline' } })
      .expect(400);

    expect(loader.createRadar).not.toHaveBeenCalled();
  });

  it('deletes a radar', async () => {
    const loader = makeLoader();
    const { app } = await makeApp(loader);

    await request(app).delete('/v1/radars/team-radar').expect(204);

    expect(loader.deleteRadar).toHaveBeenCalledWith('team-radar');
  });
});
