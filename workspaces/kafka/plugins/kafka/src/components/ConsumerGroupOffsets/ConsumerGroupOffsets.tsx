/*
 * Copyright 2020 The Backstage Authors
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
import {
  ButtonIcon,
  Card,
  CardBody,
  CardHeader,
  Cell,
  CellText,
  Flex,
  SearchField,
  Table,
  Text,
  Tooltip,
  TooltipTrigger,
  useTable,
  type ColumnConfig,
} from '@backstage/ui';
import { Link } from '@backstage/core-components';
import { RiRefreshLine } from '@remixicon/react';
import { useConsumerGroupsOffsetsForEntity } from './useConsumerGroupsOffsetsForEntity';

export type TopicPartitionInfo = {
  topic: string;
  partitionId: number;
  topicOffset: string;
  groupOffset: string;
};

type TopicRow = TopicPartitionInfo & { id: string; lag?: number };

type ColumnId = keyof Omit<TopicRow, 'id'>;

const numberColumns: { id: ColumnId; label: string; minWidth: number }[] = [
  { id: 'partitionId', label: 'Partition', minWidth: 110 },
  { id: 'topicOffset', label: 'Topic Offset', minWidth: 130 },
  { id: 'groupOffset', label: 'Group Offset', minWidth: 130 },
  { id: 'lag', label: 'Lag', minWidth: 90 },
];

const columnConfig: ColumnConfig<TopicRow>[] = [
  {
    id: 'topic',
    label: 'Topic',
    isRowHeader: true,
    isSortable: true,
    defaultWidth: '2fr',
    minWidth: 180,
    // Topic names can be long, so they wrap instead of being cut off
    cell: row => (
      <Cell>
        <Text style={{ overflowWrap: 'anywhere' }}>{row.topic}</Text>
      </Cell>
    ),
  },
  ...numberColumns.map(
    ({ id, label, minWidth }): ColumnConfig<TopicRow> => ({
      id,
      label,
      isSortable: true,
      defaultWidth: '1fr',
      minWidth,
      cell: row => <CellText title={String(row[id] ?? '')} />,
    }),
  ),
];

const toRow = (info: TopicPartitionInfo): TopicRow => ({
  ...info,
  id: `${info.topic}-${info.partitionId}`,
  lag:
    info.topicOffset && info.groupOffset
      ? Number(info.topicOffset) - Number(info.groupOffset)
      : undefined,
});

const compareRows = (a: TopicRow, b: TopicRow, column: ColumnId) =>
  column === 'topic'
    ? a.topic.localeCompare(b.topic, 'en-US', { numeric: true })
    : Number(a[column] ?? 0) - Number(b[column] ?? 0);

const searchRows = (rows: TopicRow[], query: string) => {
  const needle = query.trim().toLocaleLowerCase('en-US');
  return rows.filter(row =>
    columnConfig.some(({ id }) =>
      String(row[id as ColumnId] ?? '')
        .toLocaleLowerCase('en-US')
        .includes(needle),
    ),
  );
};

type Props = {
  loading: boolean;
  retry: () => void;
  clusterId: string;
  dashboardUrl?: string;
  consumerGroup: string;
  topics?: TopicPartitionInfo[];
};

export const ConsumerGroupOffsets = ({
  loading,
  topics,
  clusterId,
  dashboardUrl,
  consumerGroup,
  retry,
}: Props) => {
  const rows = useMemo(() => topics?.map(toRow) ?? [], [topics]);

  const { tableProps, search } = useTable({
    mode: 'complete',
    // Without data the table shows its loading skeleton instead of empty rows
    data: loading && rows.length === 0 ? undefined : rows,
    paginationOptions: { pageSize: 5 },
    sortFn: (data, { column, direction }) => {
      const sign = direction === 'descending' ? -1 : 1;
      return [...data].sort(
        (a, b) => sign * compareRows(a, b, column as ColumnId),
      );
    },
    searchFn: searchRows,
  });

  return (
    <Card>
      <CardHeader>
        <Flex
          direction={{ initial: 'column', sm: 'row' }}
          align={{ initial: 'stretch', sm: 'center' }}
          justify="between"
          gap="4"
        >
          <Text as="h2" variant="title-small">
            Consumed Topics for {consumerGroup} (
            {dashboardUrl ? (
              <Link to={dashboardUrl}>{clusterId}</Link>
            ) : (
              clusterId
            )}
            )
          </Text>
          <Flex align="center" gap="2">
            <SearchField
              aria-label={`Search topics for ${consumerGroup} (${clusterId})`}
              size="small"
              value={search.value}
              onChange={search.onChange}
            />
            <TooltipTrigger>
              <ButtonIcon
                aria-label="Refresh Data"
                variant="tertiary"
                icon={<RiRefreshLine />}
                isPending={loading}
                onPress={() => retry()}
              />
              <Tooltip>Refresh Data</Tooltip>
            </TooltipTrigger>
          </Flex>
        </Flex>
      </CardHeader>
      <CardBody>
        <Table
          columnConfig={columnConfig}
          {...tableProps}
          isStale={loading}
          emptyState={<Text color="secondary">No topics found.</Text>}
        />
      </CardBody>
    </Card>
  );
};

export const KafkaTopicsForConsumer = () => {
  const [tableProps, { retry }] = useConsumerGroupsOffsetsForEntity();
  return (
    <Flex direction="column" gap="6">
      {tableProps.consumerGroupsTopics?.map(consumerGroup => (
        <ConsumerGroupOffsets
          key={`${consumerGroup.clusterId}/${consumerGroup.consumerGroup}`}
          {...consumerGroup}
          loading={tableProps.loading}
          retry={retry}
        />
      ))}
    </Flex>
  );
};
