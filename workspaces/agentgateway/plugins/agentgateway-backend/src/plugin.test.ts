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

import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import request from 'supertest';
import { agentgatewayPlugin } from './plugin';

describe('agentgatewayPlugin', () => {
  it('starts without clusters and serves an empty overview', async () => {
    const { server } = await startTestBackend({
      features: [
        agentgatewayPlugin,
        mockServices.rootConfig.factory({ data: {} }),
      ],
    });

    await request(server)
      .get('/api/agentgateway/health')
      .set('Authorization', 'Bearer mock-none-token')
      .expect(200, { status: 'ok' });

    await request(server).get('/api/agentgateway/overview').expect(200, {
      clusters: [],
      gateways: [],
      backends: [],
      policies: [],
    });

    await request(server)
      .get('/api/agentgateway/overview')
      .set('Authorization', 'Bearer mock-none-token')
      .expect(401);
  });
});
