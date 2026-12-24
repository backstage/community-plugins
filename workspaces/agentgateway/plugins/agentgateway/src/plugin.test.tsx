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

import { renderTestApp } from '@backstage/frontend-test-utils';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { screen } from '@testing-library/react';
import { AgentgatewayOverview } from '@backstage-community/plugin-agentgateway-common';
// Imported from the package entry so a missing default export fails the test.
import plugin, { AgentgatewayApi, agentgatewayApiRef } from '.';
// Captured from GET /api/agentgateway/overview against examples/kubernetes/demo.yaml.
import fixture from './__fixtures__/overview.json';

const overview = fixture as AgentgatewayOverview;

const api = (o: AgentgatewayOverview): AgentgatewayApi => ({
  getOverview: jest.fn().mockResolvedValue(o),
  getBackend: jest.fn(),
});

const render = (o: AgentgatewayOverview) =>
  renderTestApp({
    features: [plugin],
    apis: [[agentgatewayApiRef, api(o)]],
    mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
    initialRouteEntries: ['/agentgateway'],
  });

describe('agentgateway overview page', () => {
  it('lists MCP servers, agents, LLM providers and gateways with catalog links', async () => {
    render(overview);

    expect(
      await screen.findByRole('heading', { name: 'MCP servers' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'tools-mcp' })).toHaveAttribute(
      'href',
      '/catalog/default/component/local.ai-demo.tools-mcp',
    );
    expect(
      screen.getByRole('link', { name: 'agentgateway-proxy' }),
    ).toHaveAttribute(
      'href',
      '/catalog/default/resource/local.agentgateway-system.agentgateway-proxy_gateway',
    );
    expect(screen.getByRole('link', { name: 'incident-agent' })).toBeVisible();
    expect(screen.getByText('2 degraded')).toBeInTheDocument();
    expect(screen.getByText('/mcp')).toBeInTheDocument();
    expect(screen.getByText('fetch')).toBeInTheDocument();
    expect(screen.queryByText(/is unreachable/)).not.toBeInTheDocument();
  });

  it('warns about unreachable and missing clusters', async () => {
    render({
      ...overview,
      clusters: [
        {
          name: 'prod',
          reachable: false,
          error: 'timeout',
          lastSuccessAt: '2026-01-01T00:00:00.000Z',
        },
        { name: 'eu', reachable: false, error: 'refused' },
      ],
    });
    expect(
      await screen.findByText('Cluster prod is unreachable'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Showing its last known state. timeout/),
    ).toBeVisible();
    expect(
      screen.getByText(/Its resources are not shown.* refused/),
    ).toBeVisible();
  });
});
