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

import { stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/frontend-plugin-api';
import { useEntity } from '@backstage/plugin-catalog-react';
import { ReactNode, useCallback } from 'react';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { LIVE_INTERVAL_MS } from '../hooks/usePolledValue';
import { useUsageSection } from '../usage/useUsage';
import { Flex, Header } from '@backstage/ui';
import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';
import { useProxmoxDetails } from '../hooks/useProxmoxDetails';
import {
  describeKind,
  describeName,
  DetailsError,
  DetailsSkeleton,
  ProxmoxLink,
  RefreshButton,
} from './common';
import { GuestDetails } from './GuestDetails';
import { InstanceDetails } from './InstanceDetails';
import { NodeDetails } from './NodeDetails';

function Details(props: { details: ProxmoxEntityDetails; usage: ReactNode }) {
  const { details, usage } = props;
  switch (details.type) {
    case 'vm':
    case 'container':
      return <GuestDetails details={details} usage={usage} />;
    case 'node':
      return <NodeDetails details={details} usage={usage} />;
    default:
      return <InstanceDetails details={details} usage={usage} />;
  }
}

const HEADER_OUTDENT = { marginInline: 'calc(-1 * var(--bui-space-5))' };

/** The "Proxmox" tab: everything Proxmox reports about the entity's object. */
export function ProxmoxContent() {
  const { entity } = useEntity();
  // The graphs move with every reading, so the tab reads often.
  const { value, error, loading, refresh } = useProxmoxDetails(entity, {
    intervalMs: LIVE_INTERVAL_MS,
  });
  const proxmoxApi = useApi(proxmoxApiRef);
  const entityRef = stringifyEntityRef(entity);
  const usage = useUsageSection(
    entityRef,
    value,
    useCallback(
      () => proxmoxApi.getEntityUsageHistory(entityRef),
      [proxmoxApi, entityRef],
    ),
  );

  return (
    <Flex direction="column" gap="4">
      {/* The header brings the inset of a page; the tab already has one. */}
      <div style={HEADER_OUTDENT}>
        <Header
          title={
            value ? `${describeKind(value)} ${describeName(value)}` : 'Proxmox'
          }
          customActions={
            <Flex align="center" gap="3">
              {value && <ProxmoxLink href={value.webUrl} />}
              <RefreshButton loading={loading} onRefresh={refresh} />
            </Flex>
          }
        />
      </div>

      {value && <Details details={value} usage={usage} />}
      {!value && error && (
        <DetailsError error={error} loading={loading} onRetry={refresh} />
      )}
      {!value && !error && <DetailsSkeleton rows={8} />}
    </Flex>
  );
}
