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

import { useMemo, useState } from 'react';
import useDebounce from 'react-use/esm/useDebounce';
import {
  Card,
  CardBody,
  CardHeader,
  Cell,
  CellText,
  ColumnConfig,
  Flex,
  SearchField,
  Select,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import { useApi } from '@backstage/core-plugin-api';
import { useEntityRefLink } from '@backstage/plugin-catalog-react';
import {
  LinguistAdminEntity,
  LinguistEntityState,
} from '@backstage-community/plugin-linguist-common';
import { linguistApiRef } from '../../api';
import { formatDateTime } from './format';
import { RefreshButton } from './RefreshButton';
import { PillTone, StatusPill } from './StatusPill';
import styles from './LinguistAdminPage.module.css';

type Row = LinguistAdminEntity & { id: string };
type Filter = { state?: LinguistEntityState };

const MAX_SEARCH_LENGTH = 200;

const STATE_PILLS: Record<LinguistEntityState, [PillTone, string]> = {
  processed: ['success', 'Processed'],
  pending: ['warning', 'Pending'],
  stale: ['info', 'Stale'],
};

const EntityCell = ({ entityRef }: { entityRef: string }) => {
  const getEntityLink = useEntityRefLink();
  return <CellText title={entityRef} href={getEntityLink(entityRef)} />;
};

export const EntitiesTable = ({ onRefreshed }: { onRefreshed: () => void }) => {
  const api = useApi(linguistApiRef);
  const [state, setState] = useState<'all' | LinguistEntityState>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  useDebounce(() => setSearch(searchInput.slice(0, MAX_SEARCH_LENGTH)), 300, [
    searchInput,
  ]);

  const filter = useMemo<Filter>(
    () => ({ state: state === 'all' ? undefined : state }),
    [state],
  );

  // Local overlay: rows refreshed since the last fetch show as pending.
  const [refreshed, setRefreshed] = useState<ReadonlySet<string>>(new Set());

  const { tableProps } = useTable<Row, Filter>({
    mode: 'offset',
    search,
    filter,
    getData: async ({ offset, pageSize, filter: f, search: s }) => {
      setRefreshed(new Set());
      const page = await api.listAdminEntities({
        offset,
        limit: pageSize,
        state: f?.state,
        search: s || undefined,
      });
      return {
        data: page.items.map(i => ({ ...i, id: i.entityRef })),
        totalCount: page.totalCount,
      };
    },
    paginationOptions: { pageSize: 25, pageSizeOptions: [25, 50, 100] },
  });

  const columns: ColumnConfig<Row>[] = [
    {
      id: 'entityRef',
      label: 'Entity',
      isRowHeader: true,
      cell: r => <EntityCell entityRef={r.entityRef} />,
    },
    {
      id: 'state',
      label: 'State',
      cell: r => {
        const [tone, text] =
          STATE_PILLS[refreshed.has(r.entityRef) ? 'pending' : r.state];
        return (
          <Cell>
            <StatusPill tone={tone}>{text}</StatusPill>
          </Cell>
        );
      },
    },
    {
      id: 'processedDate',
      label: 'Processed at',
      cell: r => <CellText title={formatDateTime(r.processedDate)} />,
    },
    {
      id: 'languages',
      label: 'Top languages',
      cell: r => (
        <CellText
          title={
            r.languages
              .slice(0, 3)
              .map(l => `${l.name} ${l.percentage}%`)
              .join(' · ') || '—'
          }
        />
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      cell: r => (
        <Cell>
          <RefreshButton
            entityRef={r.entityRef}
            onRefreshed={() => {
              setRefreshed(prev => new Set(prev).add(r.entityRef));
              onRefreshed();
            }}
          />
        </Cell>
      ),
    },
  ];

  const filtered = state !== 'all' || search !== '';

  return (
    <Card className={styles.card}>
      <CardHeader>
        <Flex justify="between" align="end" gap="4" className={styles.toolbar}>
          <div>
            <Text as="h2" variant="title-x-small" weight="bold">
              Entities
            </Text>
            <Text as="p" variant="body-small" color="secondary">
              Every entity Linguist tracks, with its latest language breakdown
            </Text>
          </div>
          <Flex gap="3" align="end">
            <SearchField
              aria-label="Search entities"
              placeholder="Search by entity reference"
              value={searchInput}
              onChange={setSearchInput}
              className={styles.search}
            />
            <Select
              aria-label="Filter by state"
              value={state}
              onChange={k => setState(k as typeof state)}
              className={styles.stateFilter}
              options={[
                { id: 'all', label: 'All states' },
                { id: 'processed', label: 'Processed' },
                { id: 'pending', label: 'Pending' },
                { id: 'stale', label: 'Stale' },
              ]}
            />
          </Flex>
        </Flex>
      </CardHeader>
      <CardBody>
        <Table
          columnConfig={columns}
          emptyState={
            <Text as="p" variant="body-small" color="secondary">
              {filtered
                ? 'No entities match these filters.'
                : 'No entities are tracked yet. They appear after the next scheduled run.'}
            </Text>
          }
          {...tableProps}
        />
      </CardBody>
    </Card>
  );
};
