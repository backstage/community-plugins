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

const { DateTime } = require('luxon');

// SQLite stores dates as text, which only sorts correctly if it's all in UTC
const toUtc = value => {
  if (typeof value !== 'string') {
    return value;
  }
  const text = value.trim();
  const date = text.includes(' ')
    ? DateTime.fromSQL(text, { zone: 'utc' })
    : DateTime.fromISO(text, { zone: 'utc' });
  return date.toSQL() ?? value;
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function up(knex) {
  await knex.schema.alterTable('announcements', table => {
    table.timestamp('published_at').nullable();
  });

  const now = new Date();
  const rows = await knex('announcements').select(
    'id',
    'active',
    'created_at',
    'start_at',
  );
  for (const { id, active, ...row } of rows) {
    const createdAt = toUtc(row.created_at);
    const startAt = toUtc(row.start_at);
    const publishedAt = new Date(startAt) > now ? startAt : createdAt;

    await knex('announcements')
      .where({ id })
      .update({
        published_at: active ? publishedAt : null,
        ...(typeof createdAt === 'string' && { created_at: createdAt }),
      });
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function down(knex) {
  await knex.schema.alterTable('announcements', table => {
    table.dropColumn('published_at');
  });
};
