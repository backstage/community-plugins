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

import type { RouteFunc } from '@backstage/frontend-plugin-api';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import {
  Cell,
  CellText,
  ColumnConfig,
  Flex,
  Link,
  SearchField,
  SortDescriptor,
  Table,
  Text,
  useTable,
} from '@backstage/ui';

import {
  RiAlertLine,
  RiArrowLeftLine,
  RiExternalLinkLine,
} from '@remixicon/react';

import { SEVERITY_COLORS } from '../../lib/utils';
import {
  Layer,
  Vulnerability,
  VulnerabilityListItem,
  VulnerabilityOrder,
} from '../../types';

type QuayTagDetailsProps = {
  layer: Layer;
  digest: string;
  rootLink: RouteFunc<undefined>;
};

// from: https://github.com/quay/quay/blob/f1d85588157eababc3cbf789002c5db521dbd616/web/src/routes/TagDetails/SecurityReport/SecurityReportTable.tsx#L43
const getVulnerabilityLink = (link: string) => link.split(' ')[0];

type Row = { id: string } & VulnerabilityListItem;

const columnConfig: ColumnConfig<Row>[] = [
  {
    id: 'Name',
    label: 'Advisory',
    cell: item => {
      const link = item.Link?.trim();
      return (
        <Cell>
          {item.Name}
          {link && link.length > 0 ? (
            <>
              <Link
                key="advisory-link"
                href={getVulnerabilityLink(link)}
                target="_blank"
                aria-label="Open advisory"
                style={{
                  display: 'inline',
                  whiteSpace: 'nowrap',
                  marginInlineStart: '0.25em',
                }}
              >
                <RiExternalLinkLine
                  style={{
                    width: '1em',
                    height: '1em',
                  }}
                />
              </Link>
            </>
          ) : null}
        </Cell>
      );
    },
    isRowHeader: true,
    isSortable: true,
  },
  {
    id: 'Severity',
    label: 'Severity',
    cell: item => (
      <CellText
        leadingIcon={
          <RiAlertLine color={SEVERITY_COLORS[item.Severity]} size={20} />
        }
        title={item.Severity}
      />
    ),
    isSortable: true,
  },
  {
    id: 'PackageName',
    label: 'Package Name',
    cell: item => <CellText title={item.PackageName} />,
    isSortable: true,
  },
  {
    id: 'CurrentVersion',
    label: 'Current Version',
    cell: item => <CellText title={item.CurrentVersion} />,
    isSortable: true,
  },
  {
    id: 'FixedBy',
    label: 'Fixed By',
    cell: item => (
      <CellText title={item.FixedBy.length > 0 ? item.FixedBy : '(None)'} />
    ),
    isSortable: true,
  },
];

const sortFn = (data: Row[], sort: SortDescriptor): Row[] => {
  const sortedData = [...data];
  switch (sort.column) {
    case 'Severity': {
      sortedData.sort((a, b) => {
        const severityA = VulnerabilityOrder[a.Severity];
        const severityB = VulnerabilityOrder[b.Severity];
        return severityA - severityB;
      });
      break;
    }
    default: {
      sortedData.sort((a, b) => {
        const aVal = String((a as Record<string, any>)[sort.column]);
        const bVal = String((b as Record<string, any>)[sort.column]);
        return aVal.localeCompare(bVal);
      });
    }
  }
  if (sort.direction === 'descending') {
    sortedData.reverse(); // mutates the array
  }
  return sortedData;
};

export const searchFn = (data: Row[], search: string): Row[] => {
  const lower = search.toLowerCase();
  if (!search) {
    return data;
  }
  return data.filter(
    item =>
      item.Name.toLowerCase().includes(lower) ||
      item.Severity.toLowerCase().includes(lower) ||
      item.PackageName.toLowerCase().includes(lower) ||
      item.CurrentVersion?.toLowerCase().includes(lower) ||
      item.FixedBy?.toLowerCase().includes(lower),
  );
};

export const QuayTagDetails = ({
  layer,
  rootLink,
  digest,
}: QuayTagDetailsProps) => {
  const vulnerabilities = useMemo(() => {
    return layer.Features.filter(
      feat => typeof feat.Vulnerabilities !== 'undefined',
    )
      .map(feature => {
        return (feature.Vulnerabilities as Vulnerability[]).map<Row>(
          (v: Vulnerability, vIndex) => {
            return {
              id: `${feature.Name}-${vIndex}`,
              ...v,
              PackageName: feature.Name,
              CurrentVersion: feature.Version,
            };
          },
        );
      })
      .flat();
  }, [layer]);

  const { tableProps, search } = useTable({
    mode: 'complete',
    data: vulnerabilities,
    initialSort: {
      column: 'Severity',
      direction: 'ascending',
    },
    sortFn,
    searchFn,
  });

  const searchField = <SearchField placeholder="Filter" {...search} />;

  return (
    <>
      <Flex align="center" mb="4">
        <Link href={rootLink()}>
          <Flex align="center" gap="2">
            <RiArrowLeftLine size={20} />
            <Text variant="body-medium">Back to repository</Text>
          </Flex>
        </Link>
      </Flex>
      <EntityInfoCard
        title={`Vulnerabilities for ${digest.substring(0, 17)}`}
        headerActions={searchField}
      >
        <Table columnConfig={columnConfig} {...tableProps} />
      </EntityInfoCard>
    </>
  );
};

export default QuayTagDetails;
