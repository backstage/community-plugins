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
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const render = (o: AgentgatewayOverview, path = '/agentgateway') => {
  const client = api(o);
  renderTestApp({
    features: [plugin],
    apis: [[agentgatewayApiRef, client]],
    mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
    initialRouteEntries: [path],
  });
  return client;
};

describe('agentgateway overview page', () => {
  it('lists backends and gateways with status and catalog links', async () => {
    render(overview);

    expect(
      await screen.findByRole('heading', { name: 'Backends (4)' }),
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
    // Only gateways are checked beyond their configuration.
    expect(screen.getAllByText('Accepted')).toHaveLength(2);
    expect(screen.getAllByText('Healthy')).toHaveLength(1);
    expect(screen.getByText('/mcp')).toBeInTheDocument();
    expect(screen.getByText('fetch')).toBeInTheDocument();
    expect(
      screen.getByText(/secret ai-demo\/openai-secret not found/),
    ).toBeVisible();
    expect(screen.queryByText(/is unreachable/)).not.toBeInTheDocument();
  });

  it('searches and filters backends', async () => {
    render(overview);
    const search = await screen.findByRole('searchbox', {
      name: 'Search backends',
    });

    // Matches a tool named in an access rule, not the backend's name.
    await userEvent.type(search, 'fetch');
    expect(
      await screen.findByRole('heading', { name: 'Backends (1 of 4)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'tools-mcp' })).toBeVisible();

    await userEvent.click(screen.getByRole('radio', { name: 'LLM' }));
    expect(
      await screen.findByText('No backends match these filters.'),
    ).toBeVisible();

    await userEvent.clear(search);
    await userEvent.click(screen.getByRole('radio', { name: 'All' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Degraded only' }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Backends (2 of 4)' }),
    ).toBeInTheDocument();
  });

  it('maps gateways to backends and their upstreams', async () => {
    render(overview);
    await userEvent.click(await screen.findByRole('radio', { name: 'Map' }));

    expect(await screen.findByText('/llm/openai')).toBeInTheDocument();
    expect(screen.getByText('gpt-4o-mini')).toBeInTheDocument();
    expect(screen.getByText('mcp-website-fetcher')).toBeInTheDocument();
    // Hidden until the graph has measured its layout.
    expect(await screen.findByRole('link', { name: 'openai' })).toHaveAttribute(
      'href',
      '/catalog/default/resource/local.ai-demo.openai',
    );
  });

  it('keeps large maps readable', async () => {
    const openai = overview.backends.find(b => b.ref.name === 'openai')!;
    const backends = Array.from({ length: 60 }, (_, i) => ({
      ...openai,
      ref: { ...openai.ref, name: `llm-${i}` },
      health: i === 59 ? ('degraded' as const) : ('healthy' as const),
    }));
    render({ ...overview, backends });
    await userEvent.click(await screen.findByRole('radio', { name: 'Map' }));

    expect(
      await screen.findByText(/Showing 50 of 60 backends, degraded first/),
    ).toBeInTheDocument();
    // The degraded backend is last in the data, but still drawn.
    expect(await screen.findByText('llm-59')).toBeInTheDocument();
    expect(screen.getByText('llm-48')).toBeInTheDocument();
    expect(screen.queryByText('llm-49')).not.toBeInTheDocument();

    expect(screen.queryByText('gpt-4o-mini')).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('switch', { name: 'Show upstreams' }),
    );
    expect(await screen.findAllByText('gpt-4o-mini')).toHaveLength(50);
  });

  it('refreshes, and shows owners that are not valid references as text', async () => {
    const [first, ...rest] = overview.backends;
    const { getOverview } = render({
      ...overview,
      backends: [{ ...first, owner: 'not a: valid/ref/' }, ...rest],
    });
    expect(await screen.findByText('not a: valid/ref/')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(getOverview).toHaveBeenCalledTimes(2));
  });

  it('keeps showing data when a refresh fails', async () => {
    const { getOverview } = render(overview);
    await screen.findByRole('heading', { name: 'Backends (4)' });

    (getOverview as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByText('boom')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'tools-mcp' })).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() =>
      expect(screen.queryByText('boom')).not.toBeInTheDocument(),
    );
  });

  it('restores filters from the URL', async () => {
    render(overview, '/agentgateway?q=ai&type=llm&degraded=true');
    expect(
      await screen.findByRole('heading', { name: 'Backends (2 of 4)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('searchbox', { name: 'Search backends' }),
    ).toHaveValue('ai');
    expect(screen.getByRole('radio', { name: 'LLM' })).toBeChecked();
  });

  it('shows all types when the last backend of the selected type is gone', async () => {
    const { getOverview } = render(overview, '/agentgateway?type=a2a');
    await screen.findByRole('heading', { name: 'Backends (1 of 4)' });

    (getOverview as jest.Mock).mockResolvedValueOnce({
      ...overview,
      backends: overview.backends.filter(b => b.type !== 'a2a'),
    });
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(
      await screen.findByRole('heading', { name: 'Backends (3)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
  });

  it('limits the badges in a table cell', async () => {
    const tools = overview.backends.find(b => b.ref.name === 'tools-mcp')!;
    render({
      ...overview,
      backends: [
        {
          ...tools,
          routes: [
            { ...tools.routes[0], paths: ['/1', '/2', '/3', '/4', '/5', '/6'] },
          ],
        },
      ],
    });
    expect(await screen.findByText('/4')).toBeInTheDocument();
    expect(screen.queryByText('/5')).not.toBeInTheDocument();
    expect(screen.getByText('+2 more')).toHaveAttribute('title', '/5\n/6');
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
