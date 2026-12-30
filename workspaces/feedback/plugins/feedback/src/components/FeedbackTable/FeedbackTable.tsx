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

import { parseEntityRef } from '@backstage/catalog-model';
import { useQueryParamState } from '@backstage/core-components';
import { useAnalytics, useApi } from '@backstage/frontend-plugin-api';
import {
  EntityPeekAheadPopover,
  EntityRefLink,
} from '@backstage/plugin-catalog-react';
import {
  Badge,
  Card,
  CardBody,
  Cell,
  ColumnConfig,
  Flex,
  Link,
  SearchField,
  Table,
  Text,
} from '@backstage/ui';
import { RiBugLine, RiFeedbackLine } from '@remixicon/react';
import { useEffect, useState } from 'react';
import useAsync from 'react-use/lib/useAsync';
import useDebounce from 'react-use/lib/useDebounce';

import { feedbackApiRef } from '../../api';
import { FeedbackCategory, FeedbackType } from '../../models/feedback.model';
import styles from './FeedbackTable.module.css';

type FeedbackRow = FeedbackType & { id: string };

const columns: ColumnConfig<FeedbackRow>[] = [
  {
    id: 'type',
    label: 'Type',
    width: '5%',
    cell: row => (
      <Cell>
        {row.feedbackType === FeedbackCategory.BUG ? (
          <RiBugLine color="var(--bui-fg-negative)" />
        ) : (
          <RiFeedbackLine color="var(--bui-fg-primary)" />
        )}
      </Cell>
    ),
  },
  {
    id: 'summary',
    width: '45%',
    label: 'Summary',
    isRowHeader: true,
    cell: row => (
      <Cell>
        <Flex direction="column" gap="1">
          <Text weight="bold" variant="body-large" className={styles.summary}>
            {row.summary}
          </Text>
          <EntityPeekAheadPopover entityRef={row.createdBy}>
            <Text variant="body-small" color="secondary">
              Submitted by{' '}
              <EntityRefLink entityRef={row.createdBy}>
                {parseEntityRef(row.createdBy).name}
              </EntityRefLink>
            </Text>
          </EntityPeekAheadPopover>
        </Flex>
      </Cell>
    ),
  },
  {
    id: 'project',
    width: '25%',
    label: 'Project',
    cell: row => (
      <Cell>
        <EntityRefLink entityRef={row.projectId}>
          {parseEntityRef(row.projectId).name}
        </EntityRefLink>
      </Cell>
    ),
  },
  {
    id: 'ticket',
    label: 'Ticket',
    cell: row => (
      <Cell>
        {row.ticketUrl ? (
          <Link target="_blank" rel="noopener noreferrer" href={row.ticketUrl}>
            {row.ticketUrl.split('/').pop()}
          </Link>
        ) : (
          'N/A'
        )}
      </Cell>
    ),
  },
  {
    id: 'tag',
    label: 'Tag',
    width: '10%',
    cell: row => (
      <Cell>
        <Badge>{row.tag}</Badge>
      </Cell>
    ),
  },
];

const pageSizes = [5, 10, 25];

export const FeedbackTable = ({
  projectId = 'all',
  onLoadingChange,
}: {
  projectId?: string;
  onLoadingChange?: (loading: boolean) => void;
}) => {
  const api = useApi(feedbackApiRef);
  const analytics = useAnalytics();
  const [feedbackId, setFeedbackId] = useQueryParamState<string>('id');
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState({ page: 1, pageSize: 5, search: '' });
  const { page, pageSize, search } = query;

  useDebounce(
    () => {
      const nextSearch = searchText.trim();
      if (nextSearch !== search) {
        if (nextSearch) analytics.captureEvent('search', nextSearch);
        setQuery(previous => ({ ...previous, page: 1, search: nextSearch }));
      }
    },
    400,
    [analytics, search, searchText],
  );

  const result = useAsync(
    () => api.getAllFeedbacks(page, pageSize, projectId, search),
    [api, page, pageSize, projectId, search],
  );
  useEffect(() => {
    onLoadingChange?.(result.loading);
  }, [onLoadingChange, result.loading]);

  const count = result.value?.count ?? 0;
  const lastPage = Math.max(1, Math.ceil(count / pageSize));
  const hasPreviousPage = page > 1 && !result.loading;
  const hasNextPage = page < lastPage && !result.loading;

  function changePage(nextPage: number) {
    analytics.captureEvent('paginate', `page: ${nextPage}, size: ${pageSize}`);
    setQuery(previous => ({ ...previous, page: nextPage }));
  }

  return (
    <Card>
      <CardBody>
        <Flex direction="column" gap="4">
          <SearchField
            aria-label="Search feedback"
            placeholder="Search Feedback"
            value={searchText}
            onChange={setSearchText}
            className={styles.search}
          />
          <Table
            columnConfig={columns}
            data={result.value?.data?.map(row => ({
              ...row,
              id: row.feedbackId,
            }))}
            isPending={result.loading}
            error={result.error}
            pagination={{
              type: 'page',
              pageSize: pageSize,
              pageSizeOptions: pageSizes,
              offset: (page - 1) * pageSize,
              totalCount: count,
              hasNextPage: hasNextPage,
              hasPreviousPage: hasPreviousPage,
              onNextPage: () => changePage(page + 1),
              onPreviousPage: () => changePage(page - 1),
              onPageSizeChange: size =>
                setQuery(previous => ({
                  ...previous,
                  page: 1,
                  pageSize: size,
                })),
              showPageSizeOptions: true,
              showPaginationLabel: true,
            }}
            rowConfig={{
              onClick: row => {
                if (!feedbackId) setFeedbackId(row.feedbackId);
              },
            }}
          />
        </Flex>
      </CardBody>
    </Card>
  );
};
