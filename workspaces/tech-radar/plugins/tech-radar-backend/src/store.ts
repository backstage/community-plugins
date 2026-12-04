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

import { ConflictError, NotFoundError, isError } from '@backstage/errors';
import { randomUUID } from 'node:crypto';

// The store is typed structurally against the knex instance the database
// service hands out; importing the full knex types would pull a second copy.
import type { Knex } from 'knex';
import type { RadarWriteInput } from '@backstage-community/plugin-tech-radar-common';

/** Where a stored radar's data came from. @public */
export type StoredRadarSource =
  | { type: 'url'; url: string }
  | { type: 'inline'; radar: Record<string, unknown> };

/** A radar as persisted in the store. @public */
export type StoredRadar = {
  id: string;
  title: string;
  description?: string;
  source: StoredRadarSource;
  createdAt?: string;
  revision: string;
};

interface RadarRow {
  id: string;
  radar_id: string;
  title: string;
  description: string | null;
  source_type: string;
  source_url: string | null;
  document: Record<string, unknown> | null;
  created_by: string;
  created_at?: Date;
  updated_at: Date;
}

function rowToStoredRadar(row: RadarRow): StoredRadar {
  return {
    id: row.radar_id,
    title: row.title,
    description: row.description ?? undefined,
    source:
      row.source_type === 'url'
        ? { type: 'url', url: row.source_url ?? '' }
        : { type: 'inline', radar: row.document ?? {} },
    revision: `${row.id}:${new Date(row.updated_at).toISOString()}`,
    createdAt: row.created_at
      ? new Date(row.created_at).toISOString()
      : undefined,
  };
}

function writeValues(input: RadarWriteInput) {
  return {
    radar_id: input.id,
    title: input.title,
    description: input.description ?? null,
    source_type: input.source.type,
    source_url: input.source.type === 'url' ? input.source.url : null,
    document: input.source.type === 'inline' ? input.source.document : null,
  };
}

function radarConflict(id: string): ConflictError {
  return new ConflictError(`A radar with id "${id}" already exists`);
}

/**
 * Persists radars created through the Tech Radar UI. Config-defined radars
 * are handled separately and take precedence on id conflicts.
 */
/** Database store for UI-managed radars. @public */
export class RadarStore {
  private readonly knex: Knex;

  private constructor(knex: Knex) {
    this.knex = knex;
  }

  static create(knex: Knex): RadarStore {
    // The schema uses PostgreSQL-only features (jsonb, returning, and the
    // clock_timestamp-based revision bump in update()); fail fast rather
    // than corrupting writes on other clients like the dev SQLite fallback.
    const client = knex.client.config.client;
    if (client !== 'pg') {
      throw new Error(
        `tech-radar requires PostgreSQL; database client is "${client}". Configure backend.database with the "pg" client.`,
      );
    }
    return new RadarStore(knex);
  }

  async list(): Promise<StoredRadar[]> {
    const rows = await this.knex<RadarRow>('tech_radar_radars').select('*');
    return rows.map(rowToStoredRadar);
  }

  async get(radarId: string): Promise<StoredRadar | undefined> {
    const row = await this.knex<RadarRow>('tech_radar_radars')
      .where({ radar_id: radarId })
      .first();
    return row ? rowToStoredRadar(row) : undefined;
  }

  async create(
    input: RadarWriteInput,
    createdBy: string,
  ): Promise<StoredRadar> {
    const [row] = await this.knex<RadarRow>('tech_radar_radars')
      .insert({
        id: randomUUID(),
        ...writeValues(input),
        created_by: createdBy,
      })
      .onConflict('radar_id')
      .ignore()
      .returning('*');
    if (!row) {
      throw radarConflict(input.id);
    }
    return rowToStoredRadar(row);
  }

  async update(id: string, input: RadarWriteInput): Promise<StoredRadar> {
    try {
      const [row] = await this.knex<RadarRow>('tech_radar_radars')
        .where({ radar_id: id })
        .update({
          ...writeValues(input),
          // PostgreSQL timestamps are decoded as JS Dates. Advance at least
          // one millisecond so even rapid writes get distinct cache revisions.
          updated_at: this.knex.raw(
            "greatest(clock_timestamp(), updated_at + interval '1 millisecond')",
          ),
        })
        .returning('*');
      if (!row) {
        throw new NotFoundError(`No radar found with id "${id}"`);
      }
      return rowToStoredRadar(row);
    } catch (error) {
      if (isError(error) && 'code' in error && error.code === '23505') {
        throw radarConflict(input.id);
      }
      throw error;
    }
  }

  async remove(radarId: string): Promise<void> {
    const count = await this.knex<RadarRow>('tech_radar_radars')
      .where({ radar_id: radarId })
      .delete();
    if (!count) {
      throw new NotFoundError(`No radar found with id "${radarId}"`);
    }
  }
}
