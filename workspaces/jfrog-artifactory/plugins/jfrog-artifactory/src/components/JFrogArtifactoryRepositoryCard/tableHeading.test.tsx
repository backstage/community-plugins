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
import { TranslationFunction } from '@backstage/frontend-plugin-api';

import {
  jfrogArtifactoryMessages,
  jfrogArtifactoryTranslationRef,
} from '../../translations/ref';
import {
  filterRepositoryRows,
  getColumns,
  RepositoryRowData,
  sortRepositoryRows,
} from './tableHeading';

const rows: RepositoryRowData[] = [
  {
    id: '1.0.0',
    version: '1.0.0',
    repositories: '1 | docker-local',
    manifestHash: 'aaa111bbbb2222cccc3333dddd4444',
    modified: '2025-01-01T00:00:00.000Z',
    modifiedDisplay: 'Jan 1, 2025',
    size: '1 kB',
    sizeBytes: 1000,
  },
  {
    id: '2.0.0',
    version: '2.0.0',
    repositories: '2 | docker-remote',
    manifestHash: 'zzzz9999yyyy8888xxxx7777wwww6666',
    modified: '2025-02-01T00:00:00.000Z',
    modifiedDisplay: 'Feb 1, 2025',
    size: '2 kB',
    sizeBytes: 2000,
  },
  {
    id: '1.5.0',
    version: '1.5.0',
    repositories: '1 | docker-local',
    modified: '2025-01-15T00:00:00.000Z',
    modifiedDisplay: 'Jan 15, 2025',
    size: '1.5 kB',
    sizeBytes: 1500,
  },
];

describe('tableHeading', () => {
  describe('filterRepositoryRows', () => {
    it('returns all rows when the query is empty', () => {
      expect(filterRepositoryRows(rows, '')).toEqual(rows);
    });

    it('filters by version, repositories, manifest, modified display, and size', () => {
      expect(filterRepositoryRows(rows, '2.0.0').map(row => row.id)).toEqual([
        '2.0.0',
      ]);
      expect(
        filterRepositoryRows(rows, 'docker-remote').map(row => row.id),
      ).toEqual(['2.0.0']);
      expect(filterRepositoryRows(rows, 'zzzz9999').map(row => row.id)).toEqual(
        ['2.0.0'],
      );
      expect(filterRepositoryRows(rows, 'feb 1').map(row => row.id)).toEqual([
        '2.0.0',
      ]);
      expect(filterRepositoryRows(rows, '1.5 kb').map(row => row.id)).toEqual([
        '1.5.0',
      ]);
    });
  });

  describe('sortRepositoryRows', () => {
    it('returns the original order when no column is selected', () => {
      expect(
        sortRepositoryRows(rows, {
          column: null as any,
          direction: 'ascending',
        }),
      ).toEqual(rows);
    });

    it('sorts by version, size, and modified in both directions', () => {
      expect(
        sortRepositoryRows(rows, {
          column: 'version',
          direction: 'ascending',
        }).map(row => row.version),
      ).toEqual(['1.0.0', '1.5.0', '2.0.0']);

      expect(
        sortRepositoryRows(rows, {
          column: 'size',
          direction: 'descending',
        }).map(row => row.sizeBytes),
      ).toEqual([2000, 1500, 1000]);

      expect(
        sortRepositoryRows(rows, {
          column: 'modified',
          direction: 'ascending',
        }).map(row => row.id),
      ).toEqual(['1.0.0', '1.5.0', '2.0.0']);
    });

    it('sorts by repositories and manifest hash', () => {
      expect(
        sortRepositoryRows(rows, {
          column: 'repositories',
          direction: 'ascending',
        }).map(row => row.repositories),
      ).toEqual(['1 | docker-local', '1 | docker-local', '2 | docker-remote']);

      expect(
        sortRepositoryRows(rows, {
          column: 'manifestHash',
          direction: 'ascending',
        }).map(row => row.manifestHash),
      ).toEqual([
        undefined,
        'aaa111bbbb2222cccc3333dddd4444',
        'zzzz9999yyyy8888xxxx7777wwww6666',
      ]);
    });

    it('leaves order unchanged for unknown columns', () => {
      expect(
        sortRepositoryRows(rows, {
          column: 'unknown',
          direction: 'ascending',
        }),
      ).toEqual(rows);
    });
  });

  describe('getColumns', () => {
    it('returns the expected sortable column configuration', () => {
      const t = ((key: string) => {
        const parts = key.split('.');
        let value: unknown = jfrogArtifactoryMessages;
        for (const part of parts) {
          value = (value as Record<string, unknown>)?.[part];
        }
        return typeof value === 'string' ? value : key;
      }) as unknown as TranslationFunction<
        typeof jfrogArtifactoryTranslationRef.T
      >;

      const columns = getColumns(t);

      expect(columns.map(column => column.id)).toEqual([
        'version',
        'repositories',
        'manifestHash',
        'modified',
        'size',
      ]);
      expect(columns.map(column => column.label)).toEqual([
        'Version',
        'Repositories',
        'Manifest',
        'Modified',
        'Size',
      ]);
      expect(columns.every(column => column.isSortable)).toBe(true);
      expect(columns[0].isRowHeader).toBe(true);
      expect(columns.every(column => typeof column.cell === 'function')).toBe(
        true,
      );
    });
  });
});
