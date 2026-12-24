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

import { mockErrorHandler, mockServices } from '@backstage/backend-test-utils';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  agentgatewayPolicyReadPermission,
  AgentgatewayOverview,
} from '@backstage-community/plugin-agentgateway-common';
import express from 'express';
import request from 'supertest';
import { createRouter } from './router';
import { AgentgatewayService } from './services/AgentgatewayService';
import { buildSnapshot } from './services/mapper';
import { ClusterState } from './services/KubernetesFetcher';
import demo from './__fixtures__/demo-cluster.json';

const overview: AgentgatewayOverview = {
  clusters: [{ name: 'local', reachable: true }],
  ...buildSnapshot('local', demo as unknown as ClusterState),
};

async function app(opts: { read?: boolean; policyRead?: boolean } = {}) {
  const { read = true, policyRead = true } = opts;
  const permissions = mockServices.permissions.mock();
  permissions.authorize.mockImplementation(async reqs =>
    reqs.map(r => ({
      result: (
        'permission' in r &&
        r.permission.name === agentgatewayPolicyReadPermission.name
          ? policyRead
          : read
      )
        ? AuthorizeResult.ALLOW
        : AuthorizeResult.DENY,
    })),
  );
  const service = {
    getOverview: jest.fn().mockResolvedValue(overview),
  } as unknown as AgentgatewayService;
  const router = await createRouter({
    httpAuth: mockServices.httpAuth(),
    permissions,
    service,
  });
  return express().use(router).use(mockErrorHandler());
}

describe('createRouter', () => {
  it('serves overview, backends and policies to authorized users', async () => {
    const a = await app();
    await request(a).get('/health').expect(200, { status: 'ok' });

    const res = await request(a).get('/overview').expect(200);
    expect(res.body.backends).toHaveLength(4);
    expect(res.body.policies).toHaveLength(1);

    const mcp = await request(a).get('/backends?type=mcp').expect(200);
    expect(mcp.body.map((b: any) => b.ref.name)).toEqual(['tools-mcp']);
    expect(mcp.body[0].accessRules[0].expressions).toHaveLength(2);

    await request(a).get('/backends?type=nope').expect(400);
    await request(a)
      .get('/backends/local/ai-demo/incident-agent')
      .expect(200)
      .then(r => expect(r.body.type).toBe('a2a'));
    await request(a).get('/backends/local/ai-demo/missing').expect(404);
    await request(a).get('/policies').expect(200);
    await request(a)
      .get('/gateways')
      .expect(200)
      .then(r => expect(r.body).toHaveLength(1));
  });

  it('redacts policy details without the policy read permission', async () => {
    const a = await app({ policyRead: false });
    const res = await request(a).get('/overview').expect(200);
    expect(res.body.policies).toEqual([]);
    const mcp = res.body.backends.find((b: any) => b.ref.name === 'tools-mcp');
    expect(mcp.accessRules[0]).toMatchObject({
      action: 'Allow',
      referencedTools: ['fetch'],
      expressions: [],
    });
    await request(a).get('/policies').expect(403);
  });

  it('rejects users without the read permission', async () => {
    const a = await app({ read: false });
    await request(a).get('/overview').expect(403);
    await request(a).get('/backends').expect(403);
    await request(a).get('/health').expect(200);
  });
});
