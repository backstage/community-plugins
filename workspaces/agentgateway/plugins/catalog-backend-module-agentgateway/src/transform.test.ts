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

import { AgentgatewayOverview } from '@backstage-community/plugin-agentgateway-common';
import { entityName, overviewToEntities } from './transform';
// Captured from GET /api/agentgateway/overview against examples/kubernetes/demo.yaml.
import overview from './__fixtures__/overview.json';

const opts = { defaultOwner: 'unknown', lifecycle: 'production' };

describe('overviewToEntities', () => {
  const entities = overviewToEntities(overview as AgentgatewayOverview, opts);
  const byName = (name: string) =>
    entities.find(e => e.metadata.name === name)!;

  it('creates one entity per AI resource, plus an API per MCP server', () => {
    expect(
      entities.map(e => `${e.kind}:${e.spec?.type}:${e.metadata.name}`).sort(),
    ).toEqual([
      'API:mcp:local-ai-demo-tools-mcp-api',
      'Component:ai-agent:local-ai-demo-incident-agent',
      'Component:mcp-server:local-ai-demo-tools-mcp',
      'Resource:ai-gateway:local-agentgateway-system-agentgateway-proxy',
      'Resource:llm-provider:local-ai-demo-anthropic',
      'Resource:llm-provider:local-ai-demo-openai',
    ]);
  });

  it('maps ownership, relations and annotations', () => {
    const gatewayRef =
      'resource:default/local-agentgateway-system-agentgateway-proxy';

    const mcp = byName('local-ai-demo-tools-mcp');
    expect(mcp.metadata).toMatchObject({
      title: 'tools-mcp',
      description: 'Federated MCP backend exposing internal tools',
      tags: ['agentgateway', 'mcp'],
      annotations: {
        'agentgateway.dev/resource': 'local/ai-demo/tools-mcp',
        'agentgateway.dev/kind': 'AgentgatewayBackend',
        'backstage.io/managed-by-location':
          'agentgateway:local/ai-demo/tools-mcp',
      },
    });
    expect(mcp.spec).toEqual({
      type: 'mcp-server',
      owner: 'platform-team',
      lifecycle: 'production',
      providesApis: ['api:default/local-ai-demo-tools-mcp-api'],
      dependsOn: [gatewayRef],
    });

    expect(byName('local-ai-demo-incident-agent').spec).toMatchObject({
      owner: 'sre-team',
      dependsOn: [gatewayRef],
    });
    expect(byName('local-ai-demo-openai').metadata.tags).toEqual([
      'agentgateway',
      'llm',
      'openai',
    ]);
    expect(
      byName('local-agentgateway-system-agentgateway-proxy').spec?.owner,
    ).toBe('platform-team');
  });

  it('describes the MCP endpoint in the API definition', () => {
    const def = byName('local-ai-demo-tools-mcp-api').spec
      ?.definition as string;
    expect(def).toContain('failureMode: FailOpen');
    expect(def).toContain('  - */mcp');
    expect(def).toContain(
      '  - fetcher: selector {services: mcp=enabled} -> mcp-website-fetcher (SSE)',
    );
    expect(def).toContain(
      '  - github: github-mcp.ai-demo.svc.cluster.local:80/mcp (StreamableHTTP)',
    );
  });

  it('applies defaults and options', () => {
    const noOwner = {
      ...(overview as AgentgatewayOverview),
      backends: (overview as AgentgatewayOverview).backends.map(b => ({
        ...b,
        owner: undefined,
      })),
    };
    const result = overviewToEntities(noOwner, {
      defaultOwner: 'group:default/ai-platform',
      lifecycle: 'experimental',
      system: 'ai-platform',
    });
    const mcp = result.find(e => e.spec?.type === 'mcp-server')!;
    expect(mcp.spec).toMatchObject({
      owner: 'group:default/ai-platform',
      lifecycle: 'experimental',
      system: 'ai-platform',
    });
  });
});

describe('entityName', () => {
  it('sanitizes and shortens names deterministically', () => {
    expect(
      entityName({ cluster: 'Prod', namespace: 'ai_team', name: 'x.y' }),
    ).toBe('prod-ai-team-x-y');
    const long = entityName({
      cluster: 'production-eu-west',
      namespace: 'platform-ai-gateways',
      name: 'very-long-mcp-backend-name-for-internal-tools',
    });
    expect(long.length).toBeLessThanOrEqual(63);
    expect(long).toMatch(/^[a-z0-9-]+-[0-9a-f]{8}$/);
    expect(
      entityName({
        cluster: 'production-eu-west',
        namespace: 'platform-ai-gateways',
        name: 'very-long-mcp-backend-name-for-internal-tools',
      }),
    ).toBe(long);
  });
});
