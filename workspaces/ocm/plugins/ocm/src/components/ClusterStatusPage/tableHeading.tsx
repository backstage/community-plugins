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
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import { Cell, CellText, type ColumnConfig } from '@backstage/ui';

import { ClusterStatusRowData } from '../../types';
import { Status } from '../Status';
import { Update } from '../Update';
import { NodeChips } from './NodeChips';

export const columns: ColumnConfig<ClusterStatusRowData>[] = [
  {
    id: 'name',
    label: 'Name',
    isRowHeader: true,
    isSortable: true,
    cell: row => (
      <Cell>
        <EntityRefLink entityRef={row.entity}>{row.name}</EntityRefLink>
      </Cell>
    ),
  },
  {
    id: 'status',
    label: 'Status',
    isSortable: true,
    cell: row => (
      <Cell>
        <Status status={row.status} />
      </Cell>
    ),
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure',
    isSortable: true,
    cell: row => <CellText title={row.infrastructure || '-'} />,
  },
  {
    id: 'version',
    label: 'Version',
    isSortable: true,
    cell: row => (
      <Cell>
        <Update data={{ version: row.version, update: row.update }} />
      </Cell>
    ),
  },
  {
    id: 'nodes',
    label: 'Nodes',
    isSortable: true,
    cell: row => (
      <Cell>
        <NodeChips nodes={row.nodes} />
      </Cell>
    ),
  },
];
