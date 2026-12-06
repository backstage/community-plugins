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
  mockServices,
  registerMswTestHooks,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import request from 'supertest';
import growthbookFlagsPlugin from './module';

const BASE = '/api/backstage-community-growthbook';

const backendFor = (growthbook: object) =>
  startTestBackend({
    features: [
      growthbookFlagsPlugin,
      mockServices.rootConfig.factory({ data: { growthbook } }),
    ],
  });

describe('growthbookFlagsPlugin', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);

  beforeEach(() => {
    // Requests from supertest to the in-process test backend must not be mocked.
    worker.use(rest.all(/^http:\/\/127\.0\.0\.1:/, req => req.passthrough()));
  });

  it('serves the management routes when secretKey is configured', async () => {
    let authorization: string | null = null;
    worker.use(
      rest.get('https://gb.example.com/api/v1/projects', (req, res, ctx) => {
        authorization = req.headers.get('authorization');
        return res(ctx.json({ projects: [{ id: 'p1', name: 'Checkout' }] }));
      }),
    );
    const { server } = await backendFor({
      baseUrl: 'https://gb.example.com/',
      secretKey: 'secret_abc',
    });
    const res = await request(server).get(`${BASE}/projects`);
    expect(res.body).toEqual({ projects: ['Checkout'] });
    expect(authorization).toBe('Bearer secret_abc');
  });

  it('serves the SDK router when only sdkKeys are configured', async () => {
    const { server } = await backendFor({
      baseUrl: 'https://gb.example.com',
      sdkKeys: { prod: 'sdk-1' },
    });
    expect((await request(server).get(`${BASE}/projects`)).body).toEqual({
      projects: [],
    });
    const res = await request(server).get(`${BASE}/experiments`);
    expect(res.status).toBe(501);
  });

  it('fails to start without secretKey or sdkKeys', async () => {
    await expect(
      backendFor({ baseUrl: 'https://gb.example.com' }),
    ).rejects.toThrow(/secretKey or growthbook.sdkKeys/);
  });
});
