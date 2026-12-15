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
import { Progress } from '@backstage/core-components';
import {
  Cell,
  CellText,
  ColumnConfig,
  Link,
  SortDescriptor,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';

import { securityScanComparator, vulnerabilitySummary } from '../../lib/utils';
import type { QuayTagData } from '../../types';

export const columnConfig: ColumnConfig<QuayTagData>[] = [
  {
    id: 'name',
    label: 'Tag',
    isRowHeader: true,
    isSortable: true,
    cell: item => <CellText title={item.name} />,
  },
  {
    id: 'last_modified',
    label: 'Last Modified',
    isSortable: true,
    cell: item => <CellText title={item.last_modified} />,
  },
  {
    id: 'securityScan',
    label: 'Security Scan',
    isSortable: true,
    cell: item => {
      if (!item.securityStatus && !item.securityDetails) {
        return (
          <Cell>
            <span data-testid="quay-repo-security-scan-progress">
              <Progress />
            </span>
          </Cell>
        );
      }

      if (item.securityStatus === 'queued') {
        return (
          <Cell>
            <TooltipTrigger>
              <span data-testid="quay-repo-queued-for-scan">Queued</span>
              <Tooltip>
                The manifest for this tag is queued to be scanned for
                vulnerabilities
              </Tooltip>
            </TooltipTrigger>
          </Cell>
        );
      }

      if (item.securityStatus === 'unsupported') {
        return (
          <Cell>
            <TooltipTrigger>
              <span data-testid="quay-repo-security-scan-unsupported">
                Unsupported
              </span>
              <Tooltip>
                The manifest for this tag has an operating system or package
                manager unsupported by Quay Security Scanner
              </Tooltip>
            </TooltipTrigger>
          </Cell>
        );
      }

      const tagManifest = item.manifest_digest_raw;
      const retStr = vulnerabilitySummary(item.securityDetails);
      return (
        <Cell>
          <Link
            data-testid={`${item.name}-security-scan`}
            href={`tag/${tagManifest}`}
          >
            {retStr}
          </Link>
        </Cell>
      );
    },
  },
  {
    id: 'size',
    label: 'Size',
    isSortable: true,
    cell: item => <CellText title={item.size} />,
  },
  {
    id: 'expiration',
    label: 'Expires',
    isSortable: true,
    cell: item =>
      item.expiration ? (
        <CellText title={item.expiration} />
      ) : (
        <Cell>
          <i>Never</i>
        </Cell>
      ),
  },
  {
    id: 'manifest_digest',
    label: 'Manifest',
    isSortable: true,
    cell: item => <Cell>{item.manifest_digest}</Cell>,
  },
];

export const sortFn = (
  data: QuayTagData[],
  sort: SortDescriptor,
): QuayTagData[] => {
  const sortedData = [...data];
  switch (sort.column) {
    case 'securityScan': {
      sortedData.sort(securityScanComparator);
      break;
    }
    case 'size': {
      sortedData.sort((a, b) => a.rawSize - b.rawSize);
      break;
    }
    case 'manifest_digest': {
      sortedData.sort((a, b) =>
        a.manifest_digest_raw.localeCompare(b.manifest_digest_raw),
      );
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

export const searchFn = (
  data: QuayTagData[],
  search: string,
): QuayTagData[] => {
  const lower = search.toLowerCase();
  if (!search) {
    return data;
  }
  return data.filter(
    item =>
      item.name.toLowerCase().includes(lower) ||
      item.last_modified.toLowerCase().includes(lower) ||
      item.size.toLowerCase().includes(lower) ||
      item.expiration?.toLowerCase().includes(lower) ||
      item.manifest_digest_raw?.toLowerCase().includes(lower),
  );
};
