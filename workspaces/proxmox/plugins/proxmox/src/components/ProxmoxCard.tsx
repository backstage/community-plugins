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
import {
  ProxmoxEntityDetails,
  ProxmoxGuestProtection,
  ProxmoxPowerAction,
  ProxmoxUsagePoint,
  proxmoxEntityReadPermission,
  proxmoxUsageReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/frontend-plugin-api';
import { useCallback } from 'react';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { HISTORY_INTERVAL_MS, usePolledValue } from '../hooks/usePolledValue';
import { useResolvedPath } from 'react-router-dom';
import { useProxmoxDetails } from '../hooks/useProxmoxDetails';
import { usePowerControl } from '../power/usePowerControl';
import {
  ConsoleLink,
  describeKind,
  describeName,
  DetailsError,
  DetailsSkeleton,
  ProxmoxLink,
  RefreshButton,
} from './common';
import { reachableAddresses, useGuestInfo } from '../guestInfo/useGuestInfo';
import { useGuestProtection } from '../protection/useGuestProtection';
import { GuestSummary } from './GuestDetails';
import { GuestGroupSummary } from './GuestGroupDetails';
import { InstanceSummary } from './InstanceDetails';
import { NodeSummary } from './NodeDetails';

function Summary(props: {
  details: ProxmoxEntityDetails;
  history?: ProxmoxUsagePoint[];
  addresses?: string[];
  protection?: ProxmoxGuestProtection;
}) {
  const { details, history } = props;
  switch (details.type) {
    case 'vm':
    case 'container':
      return (
        <GuestSummary
          details={details}
          history={history}
          addresses={props.addresses}
          protection={props.protection}
        />
      );
    case 'guests':
      return <GuestGroupSummary details={details} />;
    case 'node':
      return <NodeSummary details={details} history={history} />;
    default:
      return <InstanceSummary details={details} />;
  }
}

const HISTORY_NEEDS = [
  proxmoxEntityReadPermission.name,
  proxmoxUsageReadPermission.name,
];

/**
 * The overview card: what the entity is in Proxmox, its status and key facts.
 */
export function ProxmoxCard() {
  const { entity } = useEntity();
  const { value, error, loading, refresh } = useProxmoxDetails(entity);
  // The sparklines; an instance and a group have none, so their history is
  // not read.
  const proxmoxApi = useApi(proxmoxApiRef);
  const entityRef = stringifyEntityRef(entity);
  const hasSparklines =
    value !== undefined && value.type !== 'instance' && value.type !== 'guests';
  const history = usePolledValue(
    useCallback(
      async () =>
        hasSparklines ? proxmoxApi.getEntityUsageHistory(entityRef) : undefined,
      [proxmoxApi, entityRef, hasSparklines],
    ),
    { intervalMs: HISTORY_INTERVAL_MS, needs: HISTORY_NEEDS },
  );
  // The addresses of a running guest; without them the card is as before.
  const guestInfo = useGuestInfo(
    value,
    useCallback(
      () => proxmoxApi.getEntityGuestInfo(entityRef),
      [proxmoxApi, entityRef],
    ),
  );
  // The last backup of a guest; without it the card is as before.
  const protection = useGuestProtection(
    value,
    useCallback(
      () => proxmoxApi.getEntityGuestProtection(entityRef),
      [proxmoxApi, entityRef],
    ),
  );
  const power = usePowerControl(
    value,
    useCallback(
      (action: ProxmoxPowerAction) =>
        proxmoxApi.setEntityGuestPower(entityRef, action),
      [proxmoxApi, entityRef],
    ),
    refresh,
  );
  // The tab is a sibling route of the overview the card is shown on.
  const tabPath = useResolvedPath('proxmox').pathname;

  return (
    <EntityInfoCard
      title={
        value ? `${describeKind(value)} ${describeName(value)}` : 'Proxmox'
      }
      headerActions={
        <Flex align="center" gap="2">
          {power.menu}
          <RefreshButton loading={loading} onRefresh={refresh} />
        </Flex>
      }
      footerActions={
        value && (
          <Flex align="center" gap="4">
            <Link href={tabPath}>View details</Link>
            <ConsoleLink details={value} />
            <ProxmoxLink href={value.webUrl} />
          </Flex>
        )
      }
    >
      {value && (
        <Flex direction="column" gap="3">
          {power.feedback}
          <Summary
            details={value}
            history={history.value?.points}
            addresses={reachableAddresses(guestInfo.value)}
            protection={protection.value}
          />
        </Flex>
      )}
      {!value && error && (
        <DetailsError error={error} loading={loading} onRetry={refresh} />
      )}
      {!value && !error && <DetailsSkeleton />}
    </EntityInfoCard>
  );
}
