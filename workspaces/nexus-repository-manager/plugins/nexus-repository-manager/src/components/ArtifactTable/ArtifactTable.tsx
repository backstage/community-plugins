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
import { useMemo } from 'react';

import { DateTime } from 'luxon';

import { Table, type TableColumn } from '@backstage/core-components';
import { Flex, Link, Tag, TagGroup } from '@backstage/ui';

import { formatByteSize } from '../../utils/format-byte-size/format-byte-size';
import { formatDate } from '../../utils/format-date/format-date';
import { useTranslation } from '../../hooks/useTranslation';

import type { AssetHash } from '../../types';

import styles from './ArtifactTable.module.css';

export type ArtifactRowData = {
  id?: string;
  version?: string;
  artifact?: string;
  assetVariants: Set<string>;
  repositoryType?: string;
  hash?: AssetHash;
  lastModified?: string;
  sizeBytes?: number;
};

export const ArtifactTable = ({
  artifacts,
  title,
}: {
  artifacts: ArtifactRowData[];
  title: string;
}) => {
  const { t } = useTranslation();

  const columns: TableColumn<ArtifactRowData>[] = useMemo(
    () => [
      {
        title: t('table.columns.version'),
        field: 'version',
        type: 'string',
        highlight: true,
      },
      {
        title: t('table.columns.artifact'),
        field: 'artifact',
        type: 'string',
        render: rowData => (
          <>
            {rowData.artifact}
            <Flex className={styles.variants} direction="row" align="center">
              <TagGroup>
                {/* sort/reverse for stable order, and so we get `jar +sources` */}
                {[...rowData.assetVariants]
                  .sort((a, b) => a.localeCompare(b))
                  .reverse()
                  .map(variant => (
                    <Tag key={variant} className={styles.chip}>
                      {variant}
                    </Tag>
                  ))}
              </TagGroup>
            </Flex>
          </>
        ),
      },
      {
        title: t('table.columns.repositoryType'),
        field: 'repositoryType',
        type: 'string',
      },
      {
        title: t('table.columns.checksum'),
        field: 'hash',
        emptyValue: t('table.emptyValue'),
        render: rowData => {
          if (!rowData.hash) {
            return t('table.emptyValue');
          }

          return (
            <Flex direction="row" align="center" gap="1">
              <TagGroup>
                <Tag className={styles.chip}>{rowData.hash.algorithm}</Tag>
              </TagGroup>
              {rowData.hash.value.slice(0, 12)}
            </Flex>
          );
        },
        customFilterAndSearch: (term, rowData) => {
          if (!rowData.hash) {
            return false;
          }
          return rowData.hash.value.includes(term);
        },
        customSort: (a, b) => {
          if (!a.hash) {
            return -1;
          }
          if (!b.hash) {
            return 1;
          }
          if (a.hash.value === b.hash.value) {
            return 0;
          }
          return a.hash.value < b.hash.value ? -1 : 1;
        },
      },
      {
        title: t('table.columns.modified'),
        field: 'lastModified',
        type: 'string',
        defaultSort: 'desc',
        render: rowData => formatDate(rowData.lastModified),
        customFilterAndSearch: (term, rowData) =>
          formatDate(rowData.lastModified)
            .toLowerCase()
            .includes(term.toLowerCase()),
        customSort: (a, b) => {
          if (!a.lastModified) {
            return b.lastModified ? -1 : 0;
          }
          if (!b.lastModified) {
            return 1;
          }
          const aMillis = DateTime.fromISO(a.lastModified).toMillis();
          const bMillis = DateTime.fromISO(b.lastModified).toMillis();
          return aMillis - bMillis;
        },
      },
      {
        title: t('table.columns.size'),
        field: 'sizeBytes',
        render: rowData => formatByteSize(rowData.sizeBytes),
      },
    ],
    [t],
  );

  return (
    <Table
      title={t('table.title', { title } as Record<string, string>)}
      options={{
        paging: true,
        padding: 'dense',
        draggable: false,
        keepSortDirectionOnColumnSwitch: false,
        thirdSortClick: false,
      }}
      data={artifacts}
      columns={columns}
      localization={{
        toolbar: { searchPlaceholder: t('table.searchPlaceholder') },
        pagination: { labelRowsSelect: t('table.labelRowsSelect') },
      }}
      emptyContent={
        <div
          className={styles.empty}
          data-testid="nexus-repository-manager-empty-table"
        >
          {t('table.emptyContent.message')}&nbsp;
          <Link
            href="https://github.com/backstage/community-plugins/tree/main/workspaces/nexus-repository-manager/plugins/nexus-repository-manager/ANNOTATIONS.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('table.emptyContent.linkText')}
          </Link>
          .
        </div>
      }
    />
  );
};
