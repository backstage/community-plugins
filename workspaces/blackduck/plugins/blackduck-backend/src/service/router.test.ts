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
import { mockServices } from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { Entity } from '@backstage/catalog-model';
import express from 'express';
import request from 'supertest';
import {
  BlackDuckConfig,
  BlackDuckRestApi,
} from '@backstage-community/plugin-blackduck-node';

import { createRouter } from './router';
import { ConfigReader } from '@backstage/config';

jest.mock('@backstage-community/plugin-blackduck-node', () => ({
  ...jest.requireActual('@backstage-community/plugin-blackduck-node'),
  BlackDuckRestApi: jest.fn(),
}));

const component = (name: string, annotation?: string): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name,
    namespace: 'default',
    annotations: annotation ? { 'blackduck/project': annotation } : {},
  },
  spec: {},
});

describe('createRouter', () => {
  let app: express.Express;
  const permissions = mockServices.permissions.mock();
  const blackDuck = {
    auth: jest.fn(),
    getRiskProfile: jest.fn(),
    getVulnerableComponents: jest.fn(),
    getProjectVersions: jest.fn(),
    getProjectVersionDetails: jest.fn(),
  };

  beforeAll(async () => {
    const config = new ConfigReader({
      blackduck: {
        default: 'blackduck1',
        hosts: [
          {
            name: 'blackduck1',
            host: 'https://blackduck1.example.com',
            token: 'token1',
          },
          {
            name: 'blackduck2',
            host: 'https://blackduck2.example.com',
            token: 'token2',
          },
        ],
      },
    });

    const router = await createRouter({
      logger: mockServices.logger.mock(),
      config,
      permissions,
      discovery: mockServices.discovery.mock(),
      blackDuckConfig: BlackDuckConfig.fromConfig(config),
      httpAuth: mockServices.httpAuth(),
      catalog: catalogServiceMock({
        entities: [
          component('two-part', 'ProjectA/1.0'),
          component('three-part', 'blackduck2/ProjectB/2.0'),
          component('encoded', 'default/My%20Project/feature%2Fmain'),
          component('bad-escape', 'ProjectE/%E0%A4%A'),
          component('no-annotation'),
          component('malformed', 'ProjectC'),
          component('empty-part', 'blackduck2//2.0'),
          component('unknown-host', 'nope/ProjectD/1.0'),
        ],
      }),
    });
    app = express().use(router);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    permissions.authorize.mockResolvedValue([
      { result: AuthorizeResult.ALLOW },
    ]);
    (BlackDuckRestApi as unknown as jest.Mock).mockImplementation(
      () => blackDuck,
    );
    blackDuck.getRiskProfile.mockResolvedValue({ risk: true });
    blackDuck.getVulnerableComponents.mockResolvedValue({ items: [] });
    blackDuck.getProjectVersions.mockResolvedValue({
      items: [{ versionName: '2.0' }, { versionName: '2.1' }],
    });
    blackDuck.getProjectVersionDetails.mockImplementation(
      async (_project: string, version: string) =>
        version === '2.1' ? { versionName: '2.1' } : undefined,
    );
  });

  it('returns ok on health', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toEqual(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('resolves the project from the entity annotation', async () => {
    const risk = await request(app)
      .post('/risk-profile')
      .send({ entityRef: 'component:default/two-part' });
    expect(risk.status).toEqual(200);
    expect(risk.body).toEqual({ risk: true });
    expect(BlackDuckRestApi).toHaveBeenLastCalledWith(
      expect.anything(),
      'https://blackduck1.example.com',
      'token1',
    );
    expect(blackDuck.getRiskProfile).toHaveBeenCalledWith('ProjectA', '1.0');
    expect(permissions.authorize).toHaveBeenLastCalledWith(
      [
        expect.objectContaining({
          resourceRef: 'component:default/two-part',
        }),
      ],
      expect.anything(),
    );

    const vulns = await request(app)
      .post('/vulns')
      .send({ entityRef: 'component:default/three-part' });
    expect(vulns.status).toEqual(200);
    expect(BlackDuckRestApi).toHaveBeenLastCalledWith(
      expect.anything(),
      'https://blackduck2.example.com',
      'token2',
    );
    expect(blackDuck.getVulnerableComponents).toHaveBeenLastCalledWith(
      'ProjectB',
      '2.0',
    );

    const encoded = await request(app)
      .post('/risk-profile')
      .send({ entityRef: 'component:default/encoded' });
    expect(encoded.status).toEqual(200);
    expect(blackDuck.getRiskProfile).toHaveBeenLastCalledWith(
      'My Project',
      'feature/main',
    );

    const versions = await request(app)
      .post('/project-versions')
      .send({ entityRef: 'component:default/three-part' });
    expect(versions.status).toEqual(200);
    expect(blackDuck.getProjectVersions).toHaveBeenLastCalledWith('ProjectB');
  });

  it('only allows versions that belong to the entity project', async () => {
    const known = await request(app).post('/vulns').send({
      entityRef: 'component:default/three-part',
      projectVersion: '2.1',
    });
    expect(known.status).toEqual(200);
    expect(blackDuck.getProjectVersionDetails).toHaveBeenCalledWith(
      'ProjectB',
      '2.1',
    );
    expect(blackDuck.getVulnerableComponents).toHaveBeenLastCalledWith(
      'ProjectB',
      '2.1',
    );

    blackDuck.getVulnerableComponents.mockClear();
    const unknown = await request(app).post('/vulns').send({
      entityRef: 'component:default/three-part',
      projectVersion: '9.9',
    });
    expect(unknown.status).toEqual(404);

    const invalid = await request(app)
      .post('/vulns')
      .send({ entityRef: 'component:default/three-part', projectVersion: 42 });
    expect(invalid.status).toEqual(400);
    expect(blackDuck.getVulnerableComponents).not.toHaveBeenCalled();
  });

  it('rejects invalid requests before contacting Black Duck', async () => {
    const cases: Array<[object, number]> = [
      [{}, 400],
      [{ entityRef: 42 }, 400],
      [{ entityRef: 'component:default/missing' }, 404],
      [{ entityRef: 'component:default/no-annotation' }, 400],
      [{ entityRef: 'component:default/malformed' }, 400],
      [{ entityRef: 'component:default/empty-part' }, 400],
      [{ entityRef: 'component:default/unknown-host' }, 400],
      [{ entityRef: 'component:default/bad-escape' }, 400],
    ];
    for (const path of ['/risk-profile', '/vulns', '/project-versions']) {
      for (const [body, status] of cases) {
        const response = await request(app).post(path).send(body);
        expect({ path, body, status: response.status }).toEqual({
          path,
          body,
          status,
        });
      }
    }

    permissions.authorize.mockResolvedValue([{ result: AuthorizeResult.DENY }]);
    const denied = await request(app)
      .post('/vulns')
      .send({ entityRef: 'component:default/two-part' });
    expect(denied.status).toEqual(403);
    expect(BlackDuckRestApi).not.toHaveBeenCalled();
  });

  it('no longer serves the path parameter routes', async () => {
    const response = await request(app)
      .post('/vulns/blackduck1/ProjectA/1.0')
      .send({ entityRef: 'component:default/two-part' });
    expect(response.status).toEqual(404);
    expect(BlackDuckRestApi).not.toHaveBeenCalled();
  });
});
