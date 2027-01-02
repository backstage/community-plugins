/*
 * Copyright 2024 The Backstage Authors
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
import { useAsync } from 'react-use';

import { Progress } from '@backstage/core-components';
import { useApi } from '@backstage/frontend-plugin-api';
import {
  Link,
  PageSizeOption,
  SearchField,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { RiExternalLinkLine } from '@remixicon/react';

import { jfrogArtifactoryApiRef } from '../../api';
import { ArtifactType, Edge } from '../../types';
import {
  filterRepositoryRows,
  getColumns,
  RepositoryRowData,
  sortRepositoryRows,
} from './tableHeading';
import { formatByteSize, formatDate, parseSizeBytes } from '../../utils';
import { useTranslation } from '../../hooks/useTranslation';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 30, 40, 50];
const DEFAULT_PAGE_SIZE = 10;

interface JFrogArtifactoryRepositoryCardProps {
  image: string;
  target?: string;
  repoFilter?: string;
  artifactType?: ArtifactType;
}

export function JFrogArtifactoryRepositoryCard({
  image,
  target,
  repoFilter,
  artifactType = 'docker',
}: JFrogArtifactoryRepositoryCardProps) {
  const jfrogArtifactoryClient = useApi(jfrogArtifactoryApiRef);
  const { t } = useTranslation();
  const title = t('table.title', { image });

  const { loading, value: tagsResponse } = useAsync(async () => {
    return jfrogArtifactoryClient.getTags(
      image,
      target,
      repoFilter,
      artifactType,
    );
  }, [jfrogArtifactoryClient, image, target, repoFilter, artifactType]);

  const data = useMemo<RepositoryRowData[]>(() => {
    const edges = tagsResponse?.data.versions.edges ?? [];
    return edges.map((edge: Edge) => {
      const sizeBytes = parseSizeBytes(edge.node.size);

      return {
        id: edge.node.name,
        version: edge.node.name,
        repositories:
          `${edge.node.repos.length}` +
          ' | ' +
          `${edge.node.repos.map(repo => repo.name).join('| ')}`,
        manifestHash:
          artifactType === 'docker'
            ? edge.node.files.find(
                manifest => manifest.name === 'manifest.json',
              )?.sha256
            : undefined,
        modified: edge.node.modified,
        modifiedDisplay: formatDate(edge.node.modified),
        size: formatByteSize(sizeBytes),
        sizeBytes,
      };
    });
  }, [tagsResponse, artifactType]);

  const columns = useMemo(() => {
    const allColumns = getColumns(t);
    return artifactType === 'helm'
      ? allColumns.filter(column => column.id !== 'manifestHash')
      : allColumns;
  }, [t, artifactType]);

  const pageSizeOptions = useMemo<PageSizeOption[]>(
    () =>
      PAGE_SIZE_OPTIONS.map(value => ({
        value,
        label: t('table.pagination.showResults', {
          total: String(value),
        }),
      })),
    [t],
  );

  const paginationOptions = useMemo(
    () => ({
      pageSize: DEFAULT_PAGE_SIZE,
      showPageSizeOptions: true,
      pageSizeOptions,
      getLabel: ({
        pageSize,
        offset,
        totalCount,
      }: {
        pageSize: number;
        offset?: number;
        totalCount?: number;
      }) => {
        const total = totalCount ?? 0;
        const fromCount = total === 0 ? 0 : (offset ?? 0) + 1;
        const toCount =
          total === 0 ? 0 : Math.min((offset ?? 0) + pageSize, total);

        return t('table.pagination.rangeLabel', {
          start: String(fromCount),
          end: String(toCount),
          total: String(total),
        });
      },
    }),
    [pageSizeOptions, t],
  );

  const { tableProps, search } = useTable({
    mode: 'complete',
    data,
    searchFn: filterRepositoryRows,
    sortFn: sortRepositoryRows,
    paginationOptions,
  });

  if (loading) {
    return <Progress />;
  }

  return (
    <EntityInfoCard
      title={title}
      headerActions={
        <SearchField
          aria-label={t('table.searchPlaceholder')}
          placeholder={t('table.searchPlaceholder')}
          value={search.value}
          onChange={search.onChange}
        />
      }
    >
      <Table
        aria-label={title}
        columnConfig={columns}
        emptyState={
          <div>
            <Text>
              {t('table.emptyContent.message')}&nbsp;
              <Link
                href="https://github.com/backstage/community-plugins/blob/main/workspaces/jfrog-artifactory/plugins/jfrog-artifactory/README.md"
                target="_blank"
              >
                {t('table.emptyContent.learnMore')}
                <RiExternalLinkLine
                  aria-hidden="true"
                  style={{
                    width: '1em',
                    height: '1em',
                    marginInlineStart: '0.25em',
                  }}
                />
              </Link>
            </Text>
          </div>
        }
        {...tableProps}
      />
    </EntityInfoCard>
  );
}
