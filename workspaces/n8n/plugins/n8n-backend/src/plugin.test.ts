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
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import request from 'supertest';
import { n8nPlugin } from './plugin';

describe('n8nPlugin', () => {
  it('should be defined', () => {
    expect(n8nPlugin).toBeDefined();
  });

  it('should not expose write routes when n8n.readOnly is set', async () => {
    const { server } = await startTestBackend({
      features: [
        n8nPlugin,
        mockServices.rootConfig.factory({
          data: {
            n8n: {
              baseUrl: 'https://n8n.example.com',
              apiKey: 'test-key',
              readOnly: true,
            },
          },
        }),
      ],
    });

    const health = await request(server).get('/api/n8n/health');
    expect(health.status).toBe(200);

    const response = await request(server)
      .post('/api/n8n/workflows/1/activate')
      .set('Authorization', mockCredentials.user.header());

    expect(response.status).toBe(404);
  });
});
