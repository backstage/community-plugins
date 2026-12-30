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
import { useApi } from '@backstage/frontend-plugin-api';
import { EntityInfoCard } from '@backstage/plugin-catalog-react';
import { Box, Flex, SearchField, Table, Text, useTable } from '@backstage/ui';

import { quayApiRef } from '../../api';
import { DOC_LINKS } from '../../doc-links';
import { useRepository, useTags } from '../../hooks';
import { useQuayViewPermission } from '../../hooks/useQuayViewPermission';
import PermissionAlert from '../PermissionAlert/PermissionAlert';
import { ExternalLink } from './ExternalLink';
import { columnConfig, searchFn, sortFn } from './tableConfig';

type QuayRepositoryProps = Record<never, any>;

export function QuayRepository(_props: QuayRepositoryProps) {
  const { instanceName, repository, organization } = useRepository();
  const quayApi = useApi(quayApiRef);

  const instanceConfig = quayApi.getQuayInstance(instanceName);
  const quayUiUrl = instanceConfig?.apiUrl ?? instanceConfig?.uiUrl;

  const hasViewPermission = useQuayViewPermission();

  const title = quayUiUrl ? (
    <>
      {`Quay repository: `}
      <ExternalLink
        href={`${quayUiUrl}/repository/${organization}/${repository}`}
      >{`${organization}/${repository}`}</ExternalLink>
    </>
  ) : (
    `Quay repository: ${organization}/${repository}`
  );

  const { loading, data } = useTags(instanceName, organization, repository);

  const { tableProps, search } = useTable({
    mode: 'complete',
    data,
    initialSort: {
      column: 'last_modified',
      direction: 'descending',
    },
    sortFn,
    searchFn,
  });

  const searchField = <SearchField placeholder="Filter" {...search} />;

  if (!hasViewPermission) {
    return <PermissionAlert />;
  }

  if (loading) {
    return (
      <div data-testid="quay-repo-progress">
        <EntityInfoCard title={title}>
          <Progress />
        </EntityInfoCard>
      </div>
    );
  }

  if (!data || !data.length) {
    return (
      <div data-testid="quay-repo-table">
        <EntityInfoCard title={title}>
          <Box data-testid="quay-repo-table-empty" p="4">
            <Flex direction="column" align="center" gap="2">
              <Text variant="title-small">No container images found</Text>
              <Text variant="body-medium" color="secondary">
                This repository doesn't contain any images yet, or there might
                be an access issue.
              </Text>
            </Flex>
            <Flex direction="column" align="center" gap="2">
              <Text variant="body-small" weight="bold">
                Possible solutions:
              </Text>
              <Text variant="body-small">
                1. Check if images have been pushed to this repository
              </Text>
              <Text variant="body-small">
                2. Review the application logs in your Backstage instance
              </Text>
              <Text variant="body-small">
                3. Verify your entity annotations are{' '}
                <ExternalLink href={DOC_LINKS.BACKEND_ANNOTATIONS_GUIDE}>
                  configured correctly
                </ExternalLink>
              </Text>
              <Text variant="body-small">
                4. Verify your{' '}
                <ExternalLink href={DOC_LINKS.AUTH_TOKEN_GUIDE}>
                  Quay access tokens
                </ExternalLink>{' '}
                are{' '}
                <ExternalLink href={DOC_LINKS.BACKEND_CONFIGURATION_GUIDE}>
                  configured correctly
                </ExternalLink>
              </Text>
            </Flex>
          </Box>
        </EntityInfoCard>
      </div>
    );
  }

  return (
    <div data-testid="quay-repo-table">
      <EntityInfoCard title={title} headerActions={searchField}>
        <Table columnConfig={columnConfig} {...tableProps} />
      </EntityInfoCard>
    </div>
  );
}
