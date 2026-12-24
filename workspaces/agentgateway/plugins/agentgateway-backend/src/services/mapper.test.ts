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

import { ClusterState } from './KubernetesFetcher';
import { buildSnapshot, matchesSelector } from './mapper';
// Captured from a cluster running agentgateway v1.8.1 with examples/kubernetes/demo.yaml applied.
import demo from '../__fixtures__/demo-cluster.json';

const state = demo as unknown as ClusterState;

describe('buildSnapshot', () => {
  const snapshot = buildSnapshot('local', state);
  const backend = (name: string) =>
    snapshot.backends.find(b => b.ref.name === name)!;

  it('summarizes agentgateway-managed gateways', () => {
    expect(snapshot.gateways).toHaveLength(1);
    expect(snapshot.gateways[0]).toMatchObject({
      ref: {
        cluster: 'local',
        namespace: 'agentgateway-system',
        name: 'agentgateway-proxy',
      },
      owner: 'platform-team',
      gatewayClassName: 'agentgateway',
      health: 'healthy',
      listeners: [{ name: 'http', protocol: 'HTTP', port: 80 }],
    });
    expect(snapshot.gateways[0].addresses.length).toBeGreaterThan(0);
  });

  it('classifies backends and resolves MCP targets', () => {
    expect(
      Object.fromEntries(snapshot.backends.map(b => [b.ref.name, b.type])),
    ).toEqual({
      anthropic: 'llm',
      openai: 'llm',
      'incident-agent': 'a2a',
      'tools-mcp': 'mcp',
    });

    const mcp = backend('tools-mcp');
    expect(mcp.owner).toBe('platform-team');
    expect(mcp.description).toBe(
      'Federated MCP backend exposing internal tools',
    );
    expect(mcp.mcp?.targets).toEqual([
      {
        name: 'fetcher',
        type: 'selector',
        selector: 'services: mcp=enabled',
        protocol: 'SSE',
        services: [
          {
            cluster: 'local',
            namespace: 'ai-demo',
            name: 'mcp-website-fetcher',
          },
        ],
      },
      {
        name: 'github',
        type: 'static',
        host: 'github-mcp.ai-demo.svc.cluster.local',
        port: 80,
        path: '/mcp',
        protocol: 'StreamableHTTP',
      },
    ]);
    expect(mcp.mcp?.failureMode).toBe('FailOpen');

    // Legacy appProtocol names are still discovered; failureMode defaults to FailClosed.
    const legacy = buildSnapshot('local', {
      ...state,
      backends: state.backends.map(b =>
        b.metadata.name === 'tools-mcp'
          ? { ...b, spec: { mcp: { ...b.spec!.mcp!, failureMode: undefined } } }
          : b,
      ),
      mcpServices: state.mcpServices.map(s => ({
        ...s,
        spec: {
          ...s.spec,
          ports: s.spec!.ports!.map(p => ({
            ...p,
            appProtocol: 'kgateway.dev/mcp',
          })),
        },
      })),
    }).backends.find(b => b.ref.name === 'tools-mcp')!;
    expect(legacy.mcp?.failureMode).toBe('FailClosed');
    expect(legacy.mcp?.targets[0]).toMatchObject({
      protocol: 'StreamableHTTP',
      services: [{ name: 'mcp-website-fetcher' }],
    });

    expect(backend('incident-agent').a2a).toEqual({
      host: 'incident-agent.ai-demo.svc.cluster.local',
      port: 9000,
    });
    expect(backend('openai').llm?.providers).toEqual([
      { provider: 'openai', model: 'gpt-4o-mini' },
    ]);
  });

  it('marks partially valid backends as degraded', () => {
    expect(backend('openai').health).toBe('degraded');
    expect(backend('openai').conditions[0].message).toContain(
      'secret ai-demo/openai-secret not found',
    );
    expect(backend('tools-mcp').health).toBe('healthy');
  });

  it('binds routes and attaches policies with declared tool access', () => {
    expect(backend('tools-mcp').routes).toEqual([
      {
        route: { cluster: 'local', namespace: 'ai-demo', name: 'tools-mcp' },
        gateways: [
          {
            cluster: 'local',
            namespace: 'agentgateway-system',
            name: 'agentgateway-proxy',
          },
        ],
        hostnames: [],
        paths: ['/mcp'],
      },
    ]);
    expect(backend('openai').routes[0].paths).toEqual(['/llm/openai']);

    const mcp = backend('tools-mcp');
    expect(mcp.policies).toEqual([
      { cluster: 'local', namespace: 'ai-demo', name: 'tools-mcp-authz' },
    ]);
    expect(mcp.accessRules).toEqual([
      expect.objectContaining({
        scope: 'mcp',
        action: 'Allow',
        referencedTools: ['fetch'],
      }),
    ]);
    expect(mcp.accessRules[0].expressions).toHaveLength(2);
    expect(backend('incident-agent').policies).toEqual([]);

    expect(snapshot.policies[0]).toMatchObject({
      owner: 'security-team',
      health: 'healthy',
      targets: [
        {
          group: 'agentgateway.dev',
          kind: 'AgentgatewayBackend',
          name: 'tools-mcp',
        },
      ],
      sections: ['backend.mcp.authorization'],
    });
  });

  it('ignores gateways of other controllers and routes not attached to them', () => {
    const other = buildSnapshot('local', {
      ...state,
      gatewayClasses: [
        {
          metadata: { name: 'agentgateway' },
          spec: { controllerName: 'example.com/other' },
        },
      ],
    });
    expect(other.gateways).toEqual([]);
    expect(other.backends.every(b => b.routes.length === 0)).toBe(true);
    expect(
      other.backends.find(b => b.ref.name === 'tools-mcp')?.policies,
    ).toHaveLength(1);
  });
});

describe('proxy readiness and namespace selectors', () => {
  const deployment = (ready: number, replicas = 1) => ({
    metadata: {
      name: 'agentgateway-proxy',
      namespace: 'agentgateway-system',
      labels: {
        'gateway.networking.k8s.io/gateway-name': 'agentgateway-proxy',
      },
    },
    spec: { replicas },
    status: { readyReplicas: ready },
  });
  const gateway = (s: ClusterState) => buildSnapshot('local', s).gateways[0];

  it('degrades a Programmed Gateway whose proxy pods are not ready', () => {
    expect(
      gateway({ ...state, proxyDeployments: [deployment(1)] }),
    ).toMatchObject({
      health: 'healthy',
      conditions: expect.arrayContaining([
        expect.objectContaining({ type: 'ProxyReady', status: 'True' }),
      ]),
    });
    const down = gateway({ ...state, proxyDeployments: [deployment(0)] });
    expect(down.health).toBe('degraded');
    expect(down.conditions).toContainEqual({
      type: 'ProxyReady',
      status: 'False',
      reason: 'DeploymentNotReady',
      message:
        '0/1 proxy replicas ready (Deployment agentgateway-system/agentgateway-proxy)',
    });
    expect(
      gateway({ ...state, proxyDeployments: [deployment(0, 0)] }).health,
    ).toBe('degraded');
    // Deployments not readable: fall back to the Gateway status.
    expect(gateway({ ...state, proxyDeployments: undefined }).health).toBe(
      'healthy',
    );
  });

  it('resolves selector targets across namespaces from namespace labels', () => {
    const crossNs: ClusterState = {
      ...state,
      backends: state.backends.map(b =>
        b.metadata.name === 'tools-mcp'
          ? {
              ...b,
              spec: {
                ...b.spec,
                mcp: {
                  ...b.spec!.mcp!,
                  targets: [
                    {
                      name: 'shared',
                      selector: {
                        namespaces: { matchLabels: { mcp: 'shared' } },
                        services: { matchLabels: { mcp: 'enabled' } },
                      },
                    },
                  ],
                },
              },
            }
          : b,
      ),
      mcpServices: [
        ...state.mcpServices,
        {
          ...state.mcpServices[0],
          metadata: { ...state.mcpServices[0].metadata, namespace: 'tools' },
        },
      ],
    };
    const target = (s: ClusterState) =>
      buildSnapshot('local', s).backends.find(b => b.ref.name === 'tools-mcp')!
        .mcp!.targets[0];

    expect(target(crossNs).services).toBeUndefined();
    expect(
      target({
        ...crossNs,
        namespaces: [
          { metadata: { name: 'tools', labels: { mcp: 'shared' } } },
          { metadata: { name: 'ai-demo' } },
        ],
      }).services,
    ).toEqual([
      { cluster: 'local', namespace: 'tools', name: 'mcp-website-fetcher' },
    ]);
  });
});

describe('matchesSelector', () => {
  it('supports matchLabels and matchExpressions', () => {
    const labels = { app: 'mcp', tier: 'prod' };
    expect(matchesSelector(labels, undefined)).toBe(true);
    expect(matchesSelector(labels, { matchLabels: { app: 'mcp' } })).toBe(true);
    expect(matchesSelector(labels, { matchLabels: { app: 'x' } })).toBe(false);
    expect(
      matchesSelector(labels, {
        matchExpressions: [
          { key: 'tier', operator: 'In', values: ['prod', 'staging'] },
          { key: 'team', operator: 'DoesNotExist' },
        ],
      }),
    ).toBe(true);
    expect(
      matchesSelector(labels, {
        matchExpressions: [
          { key: 'tier', operator: 'NotIn', values: ['prod'] },
        ],
      }),
    ).toBe(false);
    expect(
      matchesSelector(labels, {
        matchExpressions: [{ key: 'app', operator: 'Bogus' }],
      }),
    ).toBe(false);
  });
});
