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

import { SchedulerServiceTaskRunner } from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import { EntityProviderConnection } from '@backstage/plugin-catalog-node';
import { AgentgatewayEntityProvider } from './AgentgatewayEntityProvider';
import overview from './__fixtures__/overview.json';

describe('AgentgatewayEntityProvider', () => {
  const runner: SchedulerServiceTaskRunner = {
    run: async task => {
      await task.fn(new AbortController().signal);
    },
  };

  const setup = (response: () => Promise<Response>) => {
    const fetchMock = jest.fn(response);
    const logger = mockServices.logger.mock();
    const connection: jest.Mocked<EntityProviderConnection> = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = new AgentgatewayEntityProvider({
      auth: mockServices.auth(),
      discovery: mockServices.discovery(),
      logger,
      taskRunner: runner,
      options: { defaultOwner: 'unknown', lifecycle: 'production' },
      fetch: fetchMock as unknown as typeof fetch,
    });
    return { provider, connection, fetchMock, logger };
  };

  it('fetches the overview with service auth and applies a full mutation', async () => {
    const { provider, connection, fetchMock } = setup(
      async () => new Response(JSON.stringify(overview), { status: 200 }),
    );
    expect(provider.getProviderName()).toBe('agentgateway');
    await provider.connect(connection);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toMatch(/\/api\/agentgateway\/overview$/);
    expect((init.headers as Record<string, string>).Authorization).toMatch(
      /^Bearer mock-service-token/,
    );

    expect(connection.applyMutation).toHaveBeenCalledTimes(1);
    const mutation = connection.applyMutation.mock.calls[0][0];
    expect(mutation).toEqual({
      type: 'full',
      entities: Array(6).fill(
        expect.objectContaining({
          entity: expect.anything(),
          locationKey: 'agentgateway-provider',
        }),
      ),
    });
  });

  it('keeps existing entities when the agentgateway backend fails', async () => {
    const { provider, connection, logger } = setup(
      async () => new Response('boom', { status: 503 }),
    );
    await provider.connect(connection);
    expect(connection.applyMutation).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('keeping existing entities'),
    );
  });

  it('removes entities only when the state of every cluster is known', async () => {
    const down = { name: 'eu', reachable: false, error: 'timeout' };
    const respond = (cluster: object) => async () =>
      new Response(
        JSON.stringify({
          ...overview,
          clusters: [...overview.clusters, cluster],
        }),
      );

    // Never read since startup, e.g. Backstage restarted during an outage.
    const unknown = setup(respond(down));
    await unknown.provider.connect(unknown.connection);
    expect(unknown.connection.applyMutation).toHaveBeenCalledWith({
      type: 'delta',
      added: Array(6).fill(expect.anything()),
      removed: [],
    });

    // Read before the outage, so its last known state is in the overview.
    const known = setup(
      respond({ ...down, lastSuccessAt: '2026-01-01T00:00:00.000Z' }),
    );
    await known.provider.connect(known.connection);
    expect(known.connection.applyMutation).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'full' }),
    );
  });
});
