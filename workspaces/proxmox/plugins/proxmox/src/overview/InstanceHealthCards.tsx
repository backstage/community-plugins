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

import {
  proxmoxHealthReadPermission,
  ProxmoxInventoryInstance,
  proxmoxInventoryReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import {
  Card,
  CardBody,
  CardHeader,
  Flex,
  Link,
  Skeleton,
  Text,
} from '@backstage/ui';
import { useCallback } from 'react';
import { ProxmoxApi } from '../api/ProxmoxApi';
import { StatusDot } from '../components/common';
import { InstanceHealthFacts } from '../health/InstanceHealthCard';
import { useReadOnRequest } from '../hooks/useReadOnRequest';
import { useRefreshOn } from '../hooks/useRefreshOn';
import { InventoryPaths } from '../routes';

const GRID = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(28rem, 100%), 1fr))',
  gap: 'var(--bui-space-4)',
} as const;

const HEALTH_NEEDS = [
  proxmoxInventoryReadPermission.name,
  proxmoxHealthReadPermission.name,
];

/** Reads the health of the instance by itself, and shows it. */
function ReadHealth(props: { instance: string; refreshToken: number }) {
  const { instance } = props;
  const { value, error, loading, denied, refresh } = useReadOnRequest(
    useCallback(
      (api: ProxmoxApi) => api.getInstanceHealth(instance),
      [instance],
    ),
    HEALTH_NEEDS,
  );
  useRefreshOn(props.refreshToken, refresh);

  if (denied) {
    return (
      <Text variant="body-medium" color="secondary">
        You are not allowed to see its health.
      </Text>
    );
  }

  if (value) {
    return <InstanceHealthFacts health={value} updates={false} />;
  }
  if (loading) {
    return (
      <Flex direction="column" gap="2">
        <Skeleton height={18} width="60%" />
        <Skeleton height={18} width="45%" />
        <Skeleton height={18} width="70%" />
      </Flex>
    );
  }
  return (
    <Flex direction="column" gap="1">
      <Text variant="body-medium" color="secondary">
        Its health could not be read.
      </Text>
      {error && (
        <Text variant="body-small" color="secondary">
          {error.message}
        </Text>
      )}
    </Flex>
  );
}

/**
 * A card per instance with how its cluster is doing. Each reads its health
 * when it is shown and when `refreshToken` changes, on its own; an instance
 * the inventory could not read is not asked again.
 */
export function InstanceHealthCards(props: {
  instances: ProxmoxInventoryInstance[];
  paths: InventoryPaths;
  /** Changes when the user asks for a refresh. */
  refreshToken: number;
}) {
  const { paths } = props;
  const instances = [...props.instances].sort((a, b) =>
    a.connectionTitle.localeCompare(b.connectionTitle),
  );
  return (
    <div style={GRID}>
      {instances.map(instance => (
        <Card
          key={instance.instance}
          role="group"
          aria-label={`Instance ${instance.connectionTitle}`}
        >
          <CardHeader>
            <Flex justify="between" align="start" gap="3">
              <Flex direction="column" gap="1">
                <Link
                  href={paths.instance(instance.instance)}
                  variant="title-x-small"
                >
                  {instance.connectionTitle}
                </Link>
                <Text variant="body-small" color="secondary">
                  {[instance.clusterName, instance.version]
                    .filter(Boolean)
                    .join(' · ') || instance.instance}
                </Text>
              </Flex>
              {instance.error && <StatusDot status="unavailable" />}
            </Flex>
          </CardHeader>
          <CardBody>
            {instance.error ? (
              <Flex direction="column" gap="1">
                <Text variant="body-medium" color="secondary">
                  The instance could not be read.
                </Text>
                <Text variant="body-small" color="secondary">
                  {instance.error.message}
                </Text>
              </Flex>
            ) : (
              <ReadHealth
                instance={instance.instance}
                refreshToken={props.refreshToken}
              />
            )}
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
