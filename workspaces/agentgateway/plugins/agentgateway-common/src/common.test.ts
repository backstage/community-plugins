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
  agentgatewayEntityName,
  agentgatewayEntityRef,
  extractReferencedTools,
  healthFromConditions,
  parseResourceRef,
  stringifyResourceRef,
} from './index';

describe('resource refs', () => {
  it('round-trips and rejects malformed values', () => {
    const ref = { cluster: 'prod', namespace: 'ai', name: 'tools-mcp' };
    expect(stringifyResourceRef(ref)).toBe('prod/ai/tools-mcp');
    expect(parseResourceRef('prod/ai/tools-mcp')).toEqual(ref);
    expect(parseResourceRef(undefined)).toBeUndefined();
    expect(parseResourceRef('ai/tools-mcp')).toBeUndefined();
    expect(parseResourceRef('prod//tools-mcp')).toBeUndefined();
    expect(parseResourceRef('a/b/c/d')).toBeUndefined();
  });
});

describe('healthFromConditions', () => {
  it('derives health from relevant conditions only', () => {
    expect(healthFromConditions(undefined)).toBe('unknown');
    expect(healthFromConditions([{ type: 'Other', status: 'False' }])).toBe(
      'unknown',
    );
    expect(
      healthFromConditions([
        { type: 'Accepted', status: 'True' },
        { type: 'Programmed', status: 'True' },
      ]),
    ).toBe('healthy');
    expect(
      healthFromConditions([
        { type: 'Accepted', status: 'True' },
        { type: 'ResolvedRefs', status: 'False' },
      ]),
    ).toBe('degraded');
    expect(
      healthFromConditions([
        { type: 'Accepted', status: 'True', reason: 'PartiallyValid' },
      ]),
    ).toBe('degraded');
    expect(
      healthFromConditions([
        { type: 'Accepted', status: 'True' },
        { type: 'Programmed', status: 'Unknown' },
      ]),
    ).toBe('unknown');
  });
});

describe('extractReferencedTools', () => {
  it('finds literal tool comparisons and ignores dynamic ones', () => {
    expect(
      extractReferencedTools([
        'mcp.tool.name == "fetch"',
        "mcp.tool.name in ['list_pods', \"read_logs\"] && jwt.sub == 'x'",
        'mcp.tool.name.startsWith("get_")',
      ]),
    ).toEqual(['fetch', 'list_pods', 'read_logs']);
  });
});

describe('agentgateway entity refs', () => {
  it('builds the same refs the catalog module creates', () => {
    const ref = { cluster: 'local', namespace: 'ai-demo', name: 'tools-mcp' };
    expect(agentgatewayEntityRef(ref, 'mcp')).toBe(
      'component:default/local-ai-demo-tools-mcp',
    );
    expect(agentgatewayEntityRef(ref, 'a2a')).toBe(
      'component:default/local-ai-demo-tools-mcp',
    );
    expect(agentgatewayEntityRef(ref, 'llm')).toBe(
      'resource:default/local-ai-demo-tools-mcp',
    );
    expect(agentgatewayEntityRef(ref, 'gateway')).toBe(
      'resource:default/local-ai-demo-tools-mcp',
    );
    expect(agentgatewayEntityRef(ref, 'static')).toBeUndefined();
    expect(agentgatewayEntityName(ref, '-api')).toBe(
      'local-ai-demo-tools-mcp-api',
    );

    const long = agentgatewayEntityName({
      cluster: 'production-eu-west',
      namespace: 'platform-ai-gateways',
      name: 'very-long-mcp-backend-name-for-internal-tools',
    });
    expect(long.length).toBeLessThanOrEqual(63);
    expect(long).toMatch(/^[a-z0-9-]+-[0-9a-f]{8}$/);
  });
});
