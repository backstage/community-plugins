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

import { Entity } from '@backstage/catalog-model';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import {
  EntityProvider,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { screen, waitFor } from '@testing-library/react';
import {
  AgentgatewayOverview,
  BackendSummary,
} from '@backstage-community/plugin-agentgateway-common';
import { AgentgatewayApi, agentgatewayApiRef } from '../api/AgentgatewayApi';
import { isAgentgatewayEntity } from '../filters';
import { rootRouteRef } from '../routes';
import {
  EntityAgentgatewayCard,
  EntityAgentgatewayContent,
} from './EntityAgentgateway';
import fixture from '../__fixtures__/overview.json';

const overview = fixture as AgentgatewayOverview;
const backend = (name: string) =>
  overview.backends.find(b => b.ref.name === name)!;

const entity = (resource: string, kind = 'AgentgatewayBackend'): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'e',
    annotations: {
      'agentgateway.dev/resource': resource,
      'agentgateway.dev/kind': kind,
    },
  },
});

function render(
  element: JSX.Element,
  e: Entity,
  b?: BackendSummary,
  overviewPage = true,
) {
  const api: AgentgatewayApi = {
    getOverview: jest.fn().mockResolvedValue(overview),
    getBackend: jest.fn().mockResolvedValue(b),
  };
  return {
    api,
    ...renderInTestApp(<EntityProvider entity={e}>{element}</EntityProvider>, {
      apis: [[agentgatewayApiRef, api]],
      mountedRoutes: {
        '/catalog/:namespace/:kind/:name': entityRouteRef,
        ...(overviewPage && { '/agentgateway': rootRouteRef }),
      },
    }),
  };
}

describe('EntityAgentgatewayContent', () => {
  it('shows MCP targets, routes and declared tool access', async () => {
    const { api } = render(
      <EntityAgentgatewayContent />,
      entity('local/ai-demo/tools-mcp'),
      backend('tools-mcp'),
    );
    expect(await screen.findByText('MCP targets')).toBeInTheDocument();
    expect(api.getBackend).toHaveBeenCalledWith({
      cluster: 'local',
      namespace: 'ai-demo',
      name: 'tools-mcp',
    });
    // In the traffic path and in the targets table.
    await waitFor(() =>
      expect(screen.getAllByText('mcp-website-fetcher')).toHaveLength(2),
    );
    expect(screen.getByText('SSE')).toBeInTheDocument();
    expect(screen.getByText('FailOpen')).toBeInTheDocument();
    expect(screen.getByText('Allow')).toBeVisible();
    expect(screen.getByText('fetch')).toBeVisible();
    expect(screen.getByText(/mcp\.tool\.name == "fetch"/)).toBeVisible();
    expect(
      screen.getByText('Declared access, not verified per caller'),
    ).toBeVisible();
    expect(
      screen.getAllByRole('link', { name: 'agentgateway-proxy' })[0],
    ).toBeInTheDocument();
  });

  it('explains degraded backends and hidden policy details', async () => {
    const openai = backend('openai');
    render(
      <EntityAgentgatewayContent />,
      entity('local/ai-demo/openai'),
      openai,
    );
    expect(
      await screen.findByText('Not fully applied by agentgateway'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/secret ai-demo\/openai-secret not found/).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('gpt-4o-mini').length).toBeGreaterThan(0);

    const redacted = backend('tools-mcp');
    render(<EntityAgentgatewayContent />, entity('local/ai-demo/tools-mcp'), {
      ...redacted,
      accessRules: redacted.accessRules.map(r => ({ ...r, expressions: [] })),
    });
    expect(
      await screen.findByText(
        /requires the agentgateway.policy.read permission/,
      ),
    ).toBeInTheDocument();
  });

  it('shows gateways with their routed backends', async () => {
    render(
      <EntityAgentgatewayContent />,
      entity('local/agentgateway-system/agentgateway-proxy', 'Gateway'),
    );
    expect(await screen.findByText('Routed backends (4)')).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: 'tools-mcp' }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Successfully programmed Gateway')).toBeVisible();
  });

  it('reports malformed annotations', async () => {
    render(<EntityAgentgatewayContent />, entity('not-a-ref'));
    expect(
      await screen.findByText('Invalid agentgateway annotation'),
    ).toBeInTheDocument();
  });
});

describe('EntityAgentgatewayCard', () => {
  it('summarizes health, paths and tools', async () => {
    render(
      <EntityAgentgatewayCard />,
      entity('local/ai-demo/tools-mcp'),
      backend('tools-mcp'),
    );
    expect(await screen.findByText('/mcp')).toBeInTheDocument();
    expect(screen.getByText('fetch')).toBeVisible();
    expect(screen.getByText('Accepted')).toBeVisible();
  });
});

describe('BackToOverview', () => {
  it.each([
    ['tab', <EntityAgentgatewayContent />],
    ['card', <EntityAgentgatewayCard />],
  ])('links the %s to the overview page', async (_, element) => {
    render(element, entity('local/ai-demo/tools-mcp'), backend('tools-mcp'));
    expect(
      await screen.findByRole('link', { name: 'Back to agentgateway' }),
    ).toHaveAttribute('href', '/agentgateway');
  });

  it('is hidden when the overview page is disabled', async () => {
    render(
      <EntityAgentgatewayCard />,
      entity('local/ai-demo/tools-mcp'),
      backend('tools-mcp'),
      false,
    );
    expect(await screen.findByText('/mcp')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Back to agentgateway' }),
    ).not.toBeInTheDocument();
  });
});

describe('isAgentgatewayEntity', () => {
  it('matches only annotated entities', () => {
    expect(isAgentgatewayEntity(entity('local/a/b'))).toBe(true);
    expect(
      isAgentgatewayEntity({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'x' },
      }),
    ).toBe(false);
  });
});
