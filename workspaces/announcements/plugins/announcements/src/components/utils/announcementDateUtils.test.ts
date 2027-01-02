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
import { getPublishedAt } from './announcementDateUtils';

describe('getPublishedAt', () => {
  const created_at = '2025-01-01T12:00:00.000Z';
  const published = '2025-01-03T12:00:00.000Z';

  it.each([
    ['the publish date', published, published],
    ['the creation date for a draft', null, created_at],
    ['the creation date from an older backend', undefined, created_at],
    ['the creation date before it starts', '2999-01-01', created_at],
  ])('returns %s', (_, published_at, expected) => {
    const announcement = {
      id: '1',
      title: 'Title',
      excerpt: 'Excerpt',
      body: 'Body',
      publisher: 'user:default/publisher',
      active: true,
      created_at,
      updated_at: created_at,
      start_at: created_at,
      published_at,
    };

    expect(getPublishedAt(announcement).toJSDate()).toEqual(new Date(expected));
  });
});
