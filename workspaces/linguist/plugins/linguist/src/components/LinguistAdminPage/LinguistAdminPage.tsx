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

import { useEffect } from 'react';
import useAsyncRetry from 'react-use/esm/useAsyncRetry';
import { useApi } from '@backstage/core-plugin-api';
import { usePermission } from '@backstage/plugin-permission-react';
import { linguistAdminReadPermission } from '@backstage-community/plugin-linguist-common';
import { Alert, Button, Container, Flex, Grid, Skeleton } from '@backstage/ui';
import { linguistApiRef } from '../../api';
import { AnalysisOptionsCard } from './AnalysisOptionsCard';
import { ConfigCard } from './ConfigCard';
import { ScheduleCard } from './ScheduleCard';
import { StatCards, StateChart } from './StateCharts';
import { EntitiesTable } from './EntitiesTable';
import styles from './LinguistAdminPage.module.css';

const POLL_MS = 30_000;

const PageFrame = ({ children }: { children: React.ReactNode }) => (
  <Container className={styles.page}>{children}</Container>
);

const LoadingCards = () => (
  <Flex direction="column" gap="4">
    <Grid.Root columns={{ initial: '1', sm: '2', lg: '4' }} gap="4">
      {[0, 1, 2, 3].map(i => (
        <Skeleton key={i} height={128} />
      ))}
    </Grid.Root>
    <Grid.Root columns={{ initial: '1', lg: '3' }} gap="4">
      {[0, 1, 2].map(i => (
        <Skeleton key={i} height={280} />
      ))}
    </Grid.Root>
  </Flex>
);

const AllowedAdminPage = () => {
  const api = useApi(linguistApiRef);
  const status = useAsyncRetry(() => api.getAdminStatus(), [api]);
  const { retry } = status;

  useEffect(() => {
    const id = setInterval(retry, POLL_MS);
    return () => clearInterval(id);
  }, [retry]);

  return (
    <Flex direction="column" gap="6">
      {status.error && (
        <Alert
          status="danger"
          title="Could not load Linguist status"
          description={status.error.message}
          customActions={
            <Button size="small" variant="secondary" onPress={retry}>
              Retry
            </Button>
          }
        />
      )}
      {status.value ? (
        <>
          <StatCards
            counts={status.value.counts}
            config={status.value.config}
          />
          <Grid.Root columns={{ initial: '1', lg: '3' }} gap="4">
            <StateChart counts={status.value.counts} />
            <ScheduleCard
              config={status.value.config}
              task={status.value.task}
            />
            <ConfigCard config={status.value.config} />
          </Grid.Root>
          <AnalysisOptionsCard
            options={status.value.config.linguistJsOptions}
          />
        </>
      ) : (
        !status.error && <LoadingCards />
      )}
      <EntitiesTable onRefreshed={retry} />
    </Flex>
  );
};

export const LinguistAdminPage = () => {
  const { loading, allowed } = usePermission({
    permission: linguistAdminReadPermission,
  });
  if (loading) return <PageFrame>{null}</PageFrame>;
  return (
    <PageFrame>
      {allowed ? (
        <AllowedAdminPage />
      ) : (
        <Alert
          status="warning"
          title="You don't have permission to view the Linguist admin page."
        />
      )}
    </PageFrame>
  );
};
