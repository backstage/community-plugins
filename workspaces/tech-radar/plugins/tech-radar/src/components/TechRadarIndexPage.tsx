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
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Button,
  Container,
  Flex,
  HeaderPage,
  Text,
} from '@backstage/ui';
import { RiAddLine } from '@remixicon/react';
import { usePermission } from '@backstage/plugin-permission-react';
import { techRadarManagePermission } from '@backstage-community/plugin-tech-radar-common';
import { useApi, useRouteRef } from '@backstage/frontend-plugin-api';
import useSWR from 'swr';
import { techRadarManagementApiRef } from '../managementApiRef';
import { techRadarDetailRouteRef } from '../plugin';
import { RadarTiles } from './RadarTiles';
import { RadarFormDialog } from './RadarFormDialog/RadarFormDialog';

/**
 * Lists every radar (config-defined and UI-managed) as tiles and links to
 * each radar's detail page.
 *
 * @public
 */
export const TechRadarIndexPage = () => {
  const client = useApi(techRadarManagementApiRef);
  const navigate = useNavigate();
  const buildRadarRoute = useRouteRef(techRadarDetailRouteRef);
  const {
    data: radars,
    error,
    isLoading,
  } = useSWR('radars', () => client.listRadars());
  const {
    allowed,
    loading,
    error: permError,
  } = usePermission({
    permission: techRadarManagePermission,
  });
  const canManage = allowed && !loading && !permError;
  const [creating, setCreating] = useState(false);

  return (
    <>
      <Container mt="6">
        {isLoading && (
          <Text variant="body-medium" color="secondary">
            Loading radars…
          </Text>
        )}
        {error && (
          <Alert
            status="danger"
            title="Failed to load radars"
            description={error.message}
          />
        )}
        {radars && (
          <Flex direction="column" gap="4">
            <HeaderPage
              title="Tech Radar"
              customActions={
                canManage ? (
                  <Button
                    variant="secondary"
                    iconStart={<RiAddLine size={14} />}
                    onPress={() => setCreating(true)}
                  >
                    New radar
                  </Button>
                ) : undefined
              }
            />
            {radars.length === 0 && (
              <Flex justify="center" mt="8">
                <Text variant="body-medium" color="secondary">
                  No tech radars yet.
                </Text>
              </Flex>
            )}
            <RadarTiles
              radars={radars}
              getRadarHref={radar =>
                buildRadarRoute?.({ radarId: radar.id }) ?? '#'
              }
            />
          </Flex>
        )}
      </Container>

      {creating && (
        <RadarFormDialog
          open
          onOpenChange={setCreating}
          onSubmit={async input => {
            await client.createRadar(input);
            navigate(buildRadarRoute?.({ radarId: input.id }) ?? '#');
          }}
        />
      )}
    </>
  );
};
