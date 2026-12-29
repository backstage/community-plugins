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

const createClient = (response: Response) => {
  const fetch = jest.fn(async () => response.clone());
  const client = new AdrClient({
    discoveryApi: mockApis.discovery({ baseUrl: 'http://backend' }),
    fetchApi: { fetch } as any,
  });
  return { client, fetch };
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('AdrClient', () => {
  it('requests ADRs for an entity', async () => {
    const { client, fetch } = createClient(jsonResponse({ data: [] }));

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

  it('throws response errors returned by the backend', async () => {
    const { client } = createClient(
      jsonResponse(
        {
          error: { name: 'NotFoundError', message: 'Entity not found' },
          request: { method: 'GET', url: '/list' },
          response: { statusCode: 404 },
        },
        404,
      ),
    );

    for (const request of [
      () => client.listAdrs('component:default/service'),
      () => client.readAdr('component:default/service', '0001-adr.md'),
    ]) {
      await expect(request()).rejects.toMatchObject({
        name: 'ResponseError',
        message: expect.stringContaining('Request failed with 404'),
        cause: expect.objectContaining({ message: 'Entity not found' }),
      });
    }
  });
});
