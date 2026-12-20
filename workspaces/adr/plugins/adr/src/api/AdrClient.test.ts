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
import { mockApis } from '@backstage/test-utils';
import { AdrClient } from './AdrClient';

const createClient = (response: { ok: boolean; body: unknown }) => {
  const fetch = jest.fn(async () => ({
    ok: response.ok,
    statusText: 'Status text',
    json: async () => response.body,
  }));
  const client = new AdrClient({
    discoveryApi: mockApis.discovery({ baseUrl: 'http://backend' }),
    fetchApi: { fetch } as any,
  });
  return { client, fetch };
};

describe('AdrClient', () => {
  it('requests ADRs for an entity', async () => {
    const { client, fetch } = createClient({ ok: true, body: { data: [] } });

    await expect(client.listAdrs('component:default/service')).resolves.toEqual(
      { data: [] },
    );
    await client.readAdr('component:default/service', 'sub/0001-adr.md');

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      'http://backend/api/adr/list?entityRef=component%3Adefault%2Fservice',
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      'http://backend/api/adr/file?entityRef=component%3Adefault%2Fservice&path=sub%2F0001-adr.md',
    );
  });

  it('throws the error message returned by the backend', async () => {
    const errorResponses: Array<[unknown, string]> = [
      [{ error: { message: 'Entity not found' } }, 'Entity not found'],
      [{ message: 'Unable to fetch ADRs' }, 'Unable to fetch ADRs'],
      [{}, 'Status text'],
    ];

    for (const [body, message] of errorResponses) {
      const { client } = createClient({ ok: false, body });
      await expect(
        client.listAdrs('component:default/service'),
      ).rejects.toThrow(message);
      await expect(
        client.readAdr('component:default/service', '0001-adr.md'),
      ).rejects.toThrow(message);
    }
  });
});
