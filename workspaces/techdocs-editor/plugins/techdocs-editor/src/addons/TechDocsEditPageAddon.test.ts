/*
 * Copyright 2025 The Backstage Authors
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

import { resolveDocFilePath } from './TechDocsEditPageAddon';

const entityRef = {
  namespace: 'default',
  kind: 'Component',
  name: 'my-service',
};

describe('resolveDocFilePath', () => {
  it('preserves nested directory segments for .html canonical URLs', () => {
    expect(resolveDocFilePath('guide/setup.html', entityRef)).toBe(
      'guide/setup.md',
    );
    expect(
      resolveDocFilePath(
        'https://backstage.example.com/docs/default/component/my-service/guide/setup.html',
        entityRef,
      ),
    ).toBe('guide/setup.md');
  });

  it('handles MkDocs directory URLs with trailing slashes', () => {
    expect(resolveDocFilePath('guide/setup/', entityRef)).toBe(
      'guide/setup.md',
    );
    expect(
      resolveDocFilePath(
        'https://backstage.example.com/docs/default/component/my-service/guide/setup/',
        entityRef,
      ),
    ).toBe('guide/setup.md');
  });

  it('resolves root and index URLs to index.md', () => {
    expect(
      resolveDocFilePath(
        'https://backstage.example.com/docs/default/component/my-service/',
        entityRef,
      ),
    ).toBe('index.md');
    expect(resolveDocFilePath('index.html', entityRef)).toBe('index.md');
    expect(resolveDocFilePath('guide/index.html', entityRef)).toBe(
      'guide/index.md',
    );
  });

  it('falls back to the current router pathname when canonical URL is absent', () => {
    expect(
      resolveDocFilePath(
        undefined,
        entityRef,
        '/docs/default/component/my-service/reference/api/',
      ),
    ).toBe('reference/api.md');
  });

  it('falls back to the current router pathname when an external canonical URL lacks the entity docs prefix', () => {
    expect(
      resolveDocFilePath(
        'https://docs.example.com/my-project/guide/setup/',
        entityRef,
        '/docs/default/component/my-service/guide/setup/',
      ),
    ).toBe('guide/setup.md');
  });
});
