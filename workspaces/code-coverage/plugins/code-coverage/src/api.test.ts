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

import { CodeCoverageRestApi } from './api';

describe('CodeCoverageRestApi', () => {
  it('should encode reserved characters in the file-content path', async () => {
    const fetch = jest.fn().mockResolvedValue(
      new Response('package main', {
        headers: { 'content-type': 'text/plain' },
      }),
    );
    const api = new CodeCoverageRestApi({
      discoveryApi: {
        getBaseUrl: async () => 'http://localhost:7007/api/code-coverage',
      },
      fetchApi: { fetch },
    });

    const content = await api.getFileContentFromEntity(
      { kind: 'Component', namespace: 'default', name: 'svc' },
      'src/a&b#c.go',
    );

    expect(content).toBe('package main');
    expect(fetch).toHaveBeenCalledTimes(1);
    const url = new URL(fetch.mock.calls[0][0]);
    expect(url.search).toContain('path=src%2Fa%26b%23c.go');
    expect(url.searchParams.get('path')).toBe('src/a&b#c.go');
    expect(url.searchParams.get('entity')).toBe('component:default/svc');
  });
});
