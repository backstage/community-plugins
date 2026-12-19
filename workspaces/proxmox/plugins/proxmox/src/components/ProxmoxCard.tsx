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

import { EntityInfoCard, useEntity } from '@backstage/plugin-catalog-react';
import { Flex, Link } from '@backstage/ui';
import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';
import { useResolvedPath } from 'react-router-dom';
import { useProxmoxDetails } from '../hooks/useProxmoxDetails';
import {
  describeKind,
  describeName,
  DetailsError,
  DetailsSkeleton,
  ProxmoxLink,
  RefreshButton,
} from './common';
import { GuestSummary } from './GuestDetails';
import { InstanceSummary } from './InstanceDetails';
import { NodeSummary } from './NodeDetails';

function Summary(props: { details: ProxmoxEntityDetails }) {
  const { details } = props;
  switch (details.type) {
    case 'vm':
    case 'container':
      return <GuestSummary details={details} />;
    case 'node':
      return <NodeSummary details={details} />;
    default:
      return <InstanceSummary details={details} />;
  }
}

/**
 * The overview card: what the entity is in Proxmox, its status and key facts.
 */
export function ProxmoxCard() {
  const { entity } = useEntity();
  const { value, error, loading, refresh } = useProxmoxDetails(entity);
  // The tab is a sibling route of the overview the card is shown on.
  const tabPath = useResolvedPath('proxmox').pathname;

  return (
    <EntityInfoCard
      title={
        value ? `${describeKind(value)} ${describeName(value)}` : 'Proxmox'
      }
      headerActions={<RefreshButton loading={loading} onRefresh={refresh} />}
      footerActions={
        value && (
          <Flex align="center" gap="4">
            <Link href={tabPath}>View details</Link>
            <ProxmoxLink href={value.webUrl} />
          </Flex>
        )
      }
    >
      {value && <Summary details={value} />}
      {!value && error && (
        <DetailsError error={error} loading={loading} onRetry={refresh} />
      )}
      {!value && !error && <DetailsSkeleton />}
    </EntityInfoCard>
  );
}
