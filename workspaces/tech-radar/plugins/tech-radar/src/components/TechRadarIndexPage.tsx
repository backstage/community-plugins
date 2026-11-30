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
import { useNavigate } from 'react-router-dom';
import { Alert, Container, Header, Text } from '@backstage/ui';
import { usePermission } from '@backstage/plugin-permission-react';
import { techRadarManagePermission } from '@backstage-community/plugin-tech-radar-common';
import { techRadarManagementApiRef } from '../managementApiRef';
import { useApi } from '@backstage/core-plugin-api';
import useSWR from 'swr';
import { TechRadarIndexContent } from './TechRadarIndexContent';

/**
 * Lists every radar (config-defined and UI-managed) as cards and links to
 * each radar's detail page.
 *
 * @public
 */
export const TechRadarIndexPage = () => {
  const navigate = useNavigate();
  const client = useApi(techRadarManagementApiRef);
  const {
    data: radars,
    error,
    isLoading,
  } = useSWR('radars', () => client.listRadars());
  const { loading: checkingPermission, allowed: canManage } = usePermission({
    permission: techRadarManagePermission,
  });

  return (
    <>
      <Header
        title="Tech Radar"
        description="Browse your organization's radars"
      />
      <Container>
        {isLoading && (
          <Text variant="body-medium" color="secondary">
            Loading radars…
          </Text>
        )}
        {error && (
          <Alert status="danger" title="Could not load radars">
            {error.message}
          </Alert>
        )}
        {radars && radars.length === 0 && (
          <Text variant="body-medium" color="secondary">
            No tech radars yet.
          </Text>
        )}
        {radars && radars.length > 0 && (
          <TechRadarIndexContent
            radars={radars}
            canManage={canManage && !checkingPermission}
            onSelect={id => navigate(`../${id}`)}
          />
        )}
      </Container>
    </>
  );
};
