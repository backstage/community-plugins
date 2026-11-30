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
import { ConflictError, NotFoundError } from '@backstage/errors';
import type { RadarWriteInput } from '@backstage-community/plugin-tech-radar-common';
import type { Knex } from 'knex';
import { RadarStore } from './store';

jest.setTimeout(60_000);

const databases = TestDatabases.create({ ids: ['POSTGRES_18'] });
const directory = resolvePackagePath(
  '@backstage-community/plugin-tech-radar-backend',
  'migrations',
);

function input(id: string, title = id): RadarWriteInput {
  return { id, title, source: { type: 'inline', document: { entries: [] } } };
}

describe('RadarStore', () => {
  let database: Knex;
  let store: RadarStore;

  beforeAll(async () => {
    database = await databases.init('POSTGRES_18');
    await database.migrate.latest({ directory });
    store = RadarStore.create(database);
  });

  afterAll(async () => {
    await database?.destroy();
  });

  it('allows only one concurrent create and never overwrites the winner', async () => {
    const results = await Promise.allSettled([
      store.create(input('duplicate', 'First'), 'user:default/first'),
      store.create(input('duplicate', 'Second'), 'user:default/second'),
    ]);
    const winner = results.find(result => result.status === 'fulfilled');
    const loser = results.find(result => result.status === 'rejected');
    expect(winner?.value).toBeDefined();
    expect(loser?.reason).toBeInstanceOf(ConflictError);
    expect(await store.get('duplicate')).toEqual(winner?.value);
  });

  it('renames in place, preserving creator and creation time and advancing revision', async () => {
    const original = await store.create(
      input('original'),
      'user:default/creator',
    );
    const renamed = await store.update('original', {
      ...input('renamed', 'Renamed'),
      source: { type: 'url', url: 'https://example.com/radar.json' },
    });
    expect(await store.get('original')).toBeUndefined();
    expect(renamed).toMatchObject({
      id: 'renamed',
      title: 'Renamed',
      createdAt: original.createdAt,
    });
    expect(
      await database('tech_radar_radars')
        .where({ radar_id: 'renamed' })
        .first(),
    ).toMatchObject({
      created_by: 'user:default/creator',
      document: null,
    });
    expect(renamed.revision).not.toBe(original.revision);
    const updated = await store.update('renamed', input('renamed'));
    expect(updated.revision).not.toBe(renamed.revision);
  });

  it('leaves both rows untouched when a rename conflicts', async () => {
    const source = await store.create(input('source'), 'user:default/creator');
    const target = await store.create(input('target'), 'user:default/creator');
    await expect(
      store.update('source', input('target', 'Replacement')),
    ).rejects.toThrow(ConflictError);
    expect(await store.get('source')).toEqual(source);
    expect(await store.get('target')).toEqual(target);
  });

  it('does not resurrect a deleted radar and gives a recreated radar a new revision', async () => {
    const original = await store.create(
      input('recreate'),
      'user:default/creator',
    );
    await store.remove('recreate');
    await expect(store.remove('recreate')).rejects.toThrow(NotFoundError);
    await expect(store.update('recreate', input('recreate'))).rejects.toThrow(
      NotFoundError,
    );
    const recreated = await store.create(
      input('recreate'),
      'user:default/creator',
    );
    expect(recreated.revision).not.toBe(original.revision);
  });
});
