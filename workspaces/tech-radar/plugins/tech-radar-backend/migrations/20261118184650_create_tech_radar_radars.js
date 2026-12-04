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

/** Database-managed radars, editable from the Tech Radar overview page. */
exports.up = async function up(knex) {
  if (!(await knex.schema.hasTable('tech_radar_radars'))) {
    await knex.schema.createTable('tech_radar_radars', table => {
      table.uuid('id').primary();
      table.string('radar_id', 255).notNullable().unique();
      table.string('title', 255).notNullable();
      table.text('description').nullable();
      table.string('source_type', 32).notNullable();
      table.text('source_url').nullable();
      table.jsonb('document').nullable();
      table.string('created_by', 255).notNullable();
      table.timestamps(true, true);
    });
  }
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('tech_radar_radars');
};
