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

import { LinguistClient } from './LinguistClient';

describe('LinguistClient admin methods', () => {
  const fetch = jest.fn();
  const client = new LinguistClient({
    discoveryApi: { getBaseUrl: async () => 'http://x/api/linguist' },
    fetchApi: { fetch },
  });
  const ok = (body: unknown, status = 200) =>
    ({ ok: true, status, json: async () => body } as Response);

  beforeEach(() => fetch.mockReset());

  it('calls the admin endpoints with the right URLs, query and body', async () => {
    fetch.mockResolvedValueOnce(ok({ config: {}, task: {}, counts: {} }));
    await client.getAdminStatus();
    expect(fetch).toHaveBeenLastCalledWith(
      'http://x/api/linguist/admin/status',
    );

    fetch.mockResolvedValueOnce(ok({ items: [], totalCount: 0 }));
    await client.listAdminEntities({
      offset: 25,
      limit: 25,
      state: 'stale',
      search: 'a b',
    });
    expect(fetch).toHaveBeenLastCalledWith(
      'http://x/api/linguist/admin/entities?offset=25&limit=25&state=stale&search=a+b',
    );

    fetch.mockResolvedValueOnce(ok({ items: [], totalCount: 0 }));
    await client.listAdminEntities({ offset: 0, limit: 25 });
    expect(fetch).toHaveBeenLastCalledWith(
      'http://x/api/linguist/admin/entities?offset=0&limit=25',
    );

    fetch.mockResolvedValueOnce(ok({}, 202));
    await client.refreshEntity('component:default/a');
    expect(fetch).toHaveBeenLastCalledWith(
      'http://x/api/linguist/admin/entities/refresh',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityRef: 'component:default/a' }),
      },
    );
  });

  it('throws ResponseError on failure', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      headers: new Headers(),
      text: async () =>
        '{"error":{"name":"NotAllowedError","message":"Unauthorized"}}',
    } as unknown as Response);
    await expect(client.refreshEntity('component:default/a')).rejects.toThrow(
      /Unauthorized|403/,
    );
  });
});
