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
import { resolvePackagePath } from '@backstage/backend-plugin-api';
import { TestDatabases } from '@backstage/backend-test-utils';
import { Knex } from 'knex';
import { DateTime } from 'luxon';
import {
  AnnouncementsDatabase,
  timestampToDateTime,
} from './service/persistence/AnnouncementsDatabase';

const directory = resolvePackagePath(
  '@backstage-community/plugin-announcements-backend',
  'db/migrations',
);

const migrateUntilBefore = async (knex: Knex, target: string) => {
  const [, pending]: [unknown, { file: string }[]] = await knex.migrate.list({
    directory,
  });
  for (const { file } of pending) {
    if (file === target) {
      return;
    }
    await knex.migrate.up({ directory });
  }
  throw new Error(`Migration ${target} not found`);
};

describe('20261215120000_add_published_at.js', () => {
  const name = '20261215120000_add_published_at.js';
  const databases = TestDatabases.create({ ids: ['SQLITE_3'] });
  const base = {
    publisher: 'publisher',
    title: 'title',
    excerpt: 'excerpt',
    body: 'body',
    active: true,
    created_at: '2025-01-01 10:00:00.000 +01:00',
    updated_at: '2025-01-01 10:00:00.000 +01:00',
    start_at: '2025-01-01 10:00:00.000 +01:00',
  };
  const getRow = (knex: Knex, id: string) =>
    knex('announcements').where({ id }).first();

  it.each(databases.eachSupportedId())(
    'backfills active announcements, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      await migrateUntilBefore(knex, name);

      const createdAt = DateTime.fromISO('2025-01-01T09:00:00Z');
      const started = DateTime.now().minus({ minutes: 30 });
      const upcoming = DateTime.now().plus({ minutes: 30 });
      await knex('announcements').insert([
        {
          ...base,
          id: 'started',
          start_at: started.setZone('UTC+10').toSQL(),
        },
        {
          ...base,
          id: 'draft',
          active: false,
          created_at: '2025-01-01 10:15:00.000 +01:00',
        },
        {
          ...base,
          id: 'scheduled',
          created_at: '2025-01-01T09:20:00.000Z',
          start_at: upcoming.setZone('UTC-10').toSQL(),
        },
      ]);

      await knex.migrate.up({ directory, name });

      const publishedAt = async (id: string) =>
        timestampToDateTime((await getRow(knex, id)).published_at).toMillis();
      expect(await publishedAt('started')).toBe(createdAt.toMillis());
      expect(await publishedAt('scheduled')).toBe(upcoming.toMillis());
      expect((await getRow(knex, 'draft')).published_at).toBeNull();

      const store = new AnnouncementsDatabase(knex);
      const newDate = createdAt.plus({ minutes: 30 });
      await store.insertAnnouncement({
        ...base,
        id: 'new',
        created_at: newDate,
        updated_at: newDate,
        start_at: newDate,
        published_at: newDate,
      });
      for (const sortBy of ['published_at', 'created_at'] as const) {
        const { results } = await store.announcements({ sortBy });
        expect(results.map(({ id }) => id)).toEqual([
          'new',
          'scheduled',
          'draft',
          'started',
        ]);
      }

      await knex.migrate.down({ directory, name });

      await expect(
        knex.schema.hasColumn('announcements', 'published_at'),
      ).resolves.toBe(false);
      await expect(knex('announcements').select('id')).resolves.toHaveLength(4);
    },
  );

  it('falls back to the stored creation date when a date cannot be parsed', async () => {
    const knex = await databases.init('SQLITE_3');
    await migrateUntilBefore(knex, name);
    await knex('announcements').insert([
      { ...base, id: 'created', created_at: 'invalid' },
      { ...base, id: 'start', start_at: 'invalid' },
    ]);

    await knex.migrate.up({ directory, name });

    expect(await getRow(knex, 'created')).toMatchObject({
      created_at: 'invalid',
      published_at: 'invalid',
    });
    expect(await getRow(knex, 'start')).toMatchObject({
      created_at: '2025-01-01 09:00:00.000 Z',
      published_at: '2025-01-01 09:00:00.000 Z',
      start_at: 'invalid',
    });
  });
});
