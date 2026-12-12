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
import { useMemo, type ReactNode } from 'react';
import useAsyncFn from 'react-use/lib/useAsyncFn';
import useDebounce from 'react-use/lib/useDebounce';

import { Entity } from '@backstage/catalog-model';
import { ErrorPanel, Progress } from '@backstage/core-components';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { RequirePermission } from '@backstage/plugin-permission-react';
import {
  Box,
  Card,
  CardBody,
  CardHeader,
  Container,
  Flex,
  Header,
  SearchField,
  Table,
  Text,
  useTable,
} from '@backstage/ui';

import semver from 'semver';

import {
  ClusterOverview,
  ocmClusterReadPermission,
} from '@backstage-community/plugin-ocm-common';

import { OcmApiRef } from '../../api';
import { ClusterStatusRowData } from '../../types';
import { columns } from './tableHeading';

const CatalogClusters = () => {
  const catalogApi = useApi(catalogApiRef);
  const ocmApi = useApi(OcmApiRef);

  const [{ value: clusterEntities, loading, error }, refresh] = useAsyncFn(
    async () => {
      const clusterResourceEntities = await catalogApi.getEntities({
        filter: { kind: 'Resource', 'spec.type': 'kubernetes-cluster' },
      });

      const clusters = await ocmApi.getClusters();

      if ('error' in clusters) {
        throw new Error(clusters.error.message);
      }

      const clusterEntityMappings: Array<{
        cluster: ClusterOverview;
        entity: Entity;
      }> = [];
      clusterResourceEntities.items.forEach(entity => {
        const cluster = (clusters as ClusterOverview[]).find(
          cd => cd.name === entity.metadata.name,
        );
        if (cluster) {
          clusterEntityMappings.push({
            cluster,
            entity,
          });
        }
      });
      return clusterEntityMappings;
    },
    [catalogApi],
    { loading: true },
  );
  useDebounce(refresh, 10);

  const tableData = useMemo<ClusterStatusRowData[]>(
    () =>
      (clusterEntities ?? []).map(({ cluster, entity }) => ({
        id:
          entity.metadata.uid ??
          `${entity.metadata.namespace}/${entity.metadata.name}`,
        name: cluster.name,
        entity,
        status: cluster.status,
        infrastructure: cluster.platform,
        version: cluster.openshiftVersion,
        update: cluster.update,
        nodes: cluster.nodes,
      })),
    [clusterEntities],
  );

  const { tableProps, search } = useTable({
    mode: 'complete',
    data: loading ? undefined : tableData,
    paginationOptions: { type: 'none' },
    searchFn: (data, query) => {
      if (!query) {
        return data;
      }
      const lowerQuery = query.toLocaleLowerCase('en-US');
      return data.filter(
        row =>
          row.name.toLocaleLowerCase('en-US').includes(lowerQuery) ||
          row.infrastructure.toLocaleLowerCase('en-US').includes(lowerQuery) ||
          row.version.toLocaleLowerCase('en-US').includes(lowerQuery),
      );
    },
    sortFn: (data, sort) => {
      if (!sort) {
        return data;
      }

      return [...data].sort((a, b) => {
        let comparison = 0;

        switch (sort.column) {
          case 'name':
          case 'infrastructure':
            comparison = a[sort.column].localeCompare(b[sort.column], 'en');
            break;
          case 'status': {
            const availabilityA = a.status?.available;
            const availabilityB = b.status?.available;
            if (availabilityA === availabilityB) {
              comparison = 0;
            } else {
              comparison = availabilityA ? -1 : 1;
            }
            break;
          }
          case 'version':
            if (semver.valid(a.version) && semver.valid(b.version)) {
              comparison = semver.gt(a.version, b.version) ? 1 : -1;
            } else {
              comparison = a.version.localeCompare(b.version, 'en');
            }
            break;
          case 'nodes':
            comparison = a.nodes.length - b.nodes.length;
            break;
          default:
            comparison = 0;
        }

        return sort.direction === 'ascending' ? comparison : -comparison;
      });
    },
    initialSort: { column: 'name', direction: 'ascending' },
  });

  if (error) {
    return (
      <ErrorPanel
        title="Could not fetch clusters from Hub."
        error={error}
        defaultExpanded
      />
    );
  }

  if (loading && !clusterEntities) {
    return (
      <div style={{ textAlign: 'center' }}>
        <Progress />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <Flex align="center" justify="between" gap="3">
          <Text variant="title-small" weight="bold">
            All ({tableData.length})
          </Text>
          <SearchField
            placeholder="Filter"
            value={search.value}
            onChange={search.onChange}
            aria-label="Filter clusters"
            style={{ maxWidth: 280 }}
          />
        </Flex>
      </CardHeader>
      <CardBody>
        <Table columnConfig={columns} {...tableProps} />
      </CardBody>
    </Card>
  );
};

export const ClusterStatusPageContent = ({ logo }: { logo?: ReactNode }) => {
  return (
    <RequirePermission permission={ocmClusterReadPermission}>
      <Container>
        {logo && (
          <Box mt="5" mb="5" style={{ textAlign: 'center', maxHeight: 150 }}>
            {logo}
          </Box>
        )}
        <CatalogClusters />
      </Container>
    </RequirePermission>
  );
};

/**
 * Legacy frontend system clusters page (includes page header).
 *
 * @public
 */
export const ClusterStatusPage = ({ logo }: { logo?: ReactNode }) => {
  return (
    <>
      <Header title="Your Managed Clusters" />
      <ClusterStatusPageContent logo={logo} />
    </>
  );
};

/**
 * New Frontend System clusters page content (framework provides the page header).
 *
 * @public
 */
export const NfsClusterStatusPage = ClusterStatusPageContent;

export default ClusterStatusPage;
