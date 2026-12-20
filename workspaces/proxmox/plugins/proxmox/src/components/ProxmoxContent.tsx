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
import { useLocation, useSearchParams } from 'react-router-dom';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { LIVE_INTERVAL_MS, usePolledValue } from '../hooks/usePolledValue';
import { PowerSender, usePowerControl } from '../power/usePowerControl';
import { useUsageSection } from '../usage/useUsage';
import { Flex, Header, Link } from '@backstage/ui';
import {
  ProxmoxEntityDetails,
  ProxmoxGuestSummary,
  ProxmoxPowerAction,
  ProxmoxUsageTimeframe,
  proxmoxEntityReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { useProxmoxDetails } from '../hooks/useProxmoxDetails';
import {
  ConsoleLink,
  describeKind,
  describeName,
  DetailsError,
  DetailsSkeleton,
  ProxmoxLink,
  RefreshButton,
} from './common';
import { GuestSystem } from '../guestInfo/GuestSystem';
import { GuestInfoFetcher } from '../guestInfo/useGuestInfo';
import { GuestProtection } from '../protection/GuestProtection';
import { GuestProtectionFetcher } from '../protection/useGuestProtection';
import {
  InstanceHealthCard,
  InstanceHealthFetcher,
} from '../health/InstanceHealthCard';
import { TasksCard, TasksFetcher } from '../tasks/TasksCard';
import { GuestDetails } from './GuestDetails';
import { GuestGroupDetails } from './GuestGroupDetails';
import { InstanceDetails } from './InstanceDetails';
import { NodeDetails } from './NodeDetails';

/** The search parameter that says which guest of a group is open. */
const MEMBER_PARAM = 'vmid';

function Details(props: {
  details: ProxmoxEntityDetails;
  usage: ReactNode;
  fetchGuestInfo: GuestInfoFetcher;
  fetchProtection: GuestProtectionFetcher;
  fetchTasks: TasksFetcher;
  fetchHealth: InstanceHealthFetcher;
  guestHref: (guest: ProxmoxGuestSummary) => string;
}) {
  const { details, usage } = props;
  switch (details.type) {
    case 'vm':
    case 'container':
      return (
        <GuestDetails
          details={details}
          usage={usage}
          guestSystem={
            <GuestSystem details={details} fetchInfo={props.fetchGuestInfo} />
          }
          protection={
            <GuestProtection
              details={details}
              fetchProtection={props.fetchProtection}
            />
          }
          tasks={<TasksCard fetchTasks={props.fetchTasks} />}
        />
      );
    case 'guests':
      return (
        <GuestGroupDetails
          details={details}
          usage={usage}
          guestHref={props.guestHref}
        />
      );
    case 'node':
      return (
        <NodeDetails
          details={details}
          usage={usage}
          tasks={<TasksCard fetchTasks={props.fetchTasks} />}
        />
      );
    default:
      return (
        <InstanceDetails
          details={details}
          usage={usage}
          health={<InstanceHealthCard fetchHealth={props.fetchHealth} />}
        />
      );
  }
}

const HEADER_OUTDENT = { marginInline: 'calc(-1 * var(--bui-space-5))' };

/** The header and body every view of the tab has. */
function ContentLayout(props: {
  value?: ProxmoxEntityDetails;
  error?: Error;
  loading: boolean;
  refresh: () => void;
  errorTitle?: string;
  /** Shown above the details, also when they could not be read. */
  navigation?: ReactNode;
  /** Sends a power request for the guest the details are about. */
  sendPower: PowerSender;
  children: ReactNode;
}) {
  const { value, error, loading, refresh } = props;
  const power = usePowerControl(value, props.sendPower, refresh);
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
              {value && <ConsoleLink details={value} />}
              {value && <ProxmoxLink href={value.webUrl} />}
              {power.menu}
              <RefreshButton loading={loading} onRefresh={refresh} />
            </Flex>
          }
        />
      </div>

      {props.navigation}
      {power.feedback}
      {value && props.children}
      {!value && error && (
        <DetailsError
          error={error}
          loading={loading}
          onRetry={refresh}
          title={props.errorTitle}
        />
      )}
      {!value && !error && <DetailsSkeleton rows={8} />}
    </Flex>
  );
}

const ENTITY_READ = [proxmoxEntityReadPermission.name];

/** What the entity refers to: one object, or a group of guests. */
function EntityContent() {
  const { entity } = useEntity();
  const { pathname } = useLocation();
  // The graphs move with every reading, so the tab reads often.
  const details = useProxmoxDetails(entity, { intervalMs: LIVE_INTERVAL_MS });
  const proxmoxApi = useApi(proxmoxApiRef);
  const entityRef = stringifyEntityRef(entity);
  const usage = useUsageSection(
    entityRef,
    details.value,
    useCallback(
      (timeframe: ProxmoxUsageTimeframe) =>
        proxmoxApi.getEntityUsageHistory(entityRef, timeframe),
      [proxmoxApi, entityRef],
    ),
    proxmoxEntityReadPermission.name,
  );
  const guestHref = useCallback(
    (guest: ProxmoxGuestSummary) => `${pathname}?${MEMBER_PARAM}=${guest.vmid}`,
    [pathname],
  );

  const sendPower = useCallback(
    (action: ProxmoxPowerAction) =>
      proxmoxApi.setEntityGuestPower(entityRef, action),
    [proxmoxApi, entityRef],
  );
  const fetchGuestInfo = useCallback(
    () => proxmoxApi.getEntityGuestInfo(entityRef),
    [proxmoxApi, entityRef],
  );
  const fetchProtection = useCallback(
    () => proxmoxApi.getEntityGuestProtection(entityRef),
    [proxmoxApi, entityRef],
  );
  const fetchTasks = useCallback(
    (errorsOnly: boolean) =>
      proxmoxApi.getEntityTasks(entityRef, { errorsOnly }),
    [proxmoxApi, entityRef],
  );
  const fetchHealth = useCallback(
    () => proxmoxApi.getEntityHealth(entityRef),
    [proxmoxApi, entityRef],
  );

  return (
    <ContentLayout {...details} sendPower={sendPower}>
      {details.value && (
        <Details
          details={details.value}
          usage={usage}
          guestHref={guestHref}
          fetchGuestInfo={fetchGuestInfo}
          fetchProtection={fetchProtection}
          fetchTasks={fetchTasks}
          fetchHealth={fetchHealth}
        />
      )}
    </ContentLayout>
  );
}

/** One guest of the group the entity refers to, opened from its table. */
function MemberContent(props: { vmid: number }) {
  const { vmid } = props;
  const { entity } = useEntity();
  const { pathname } = useLocation();
  const proxmoxApi = useApi(proxmoxApiRef);
  const entityRef = stringifyEntityRef(entity);
  const details = usePolledValue(
    useCallback(
      () => proxmoxApi.getEntityGuestDetails(entityRef, vmid),
      [proxmoxApi, entityRef, vmid],
    ),
    { intervalMs: LIVE_INTERVAL_MS, needs: ENTITY_READ },
  );
  const usage = useUsageSection(
    `${entityRef}#${vmid}`,
    details.value,
    useCallback(
      (timeframe: ProxmoxUsageTimeframe) =>
        proxmoxApi.getEntityGuestUsageHistory(entityRef, vmid, timeframe),
      [proxmoxApi, entityRef, vmid],
    ),
    proxmoxEntityReadPermission.name,
  );
  const notFound =
    (details.error as { response?: { status?: number } } | undefined)?.response
      ?.status === 404;

  const sendPower = useCallback(
    (action: ProxmoxPowerAction) =>
      proxmoxApi.setEntityGuestPower(entityRef, action, vmid),
    [proxmoxApi, entityRef, vmid],
  );
  const fetchGuestInfo = useCallback(
    () => proxmoxApi.getEntityGuestInfo(entityRef, vmid),
    [proxmoxApi, entityRef, vmid],
  );
  const fetchProtection = useCallback(
    () => proxmoxApi.getEntityGuestProtection(entityRef, vmid),
    [proxmoxApi, entityRef, vmid],
  );
  const fetchTasks = useCallback(
    (errorsOnly: boolean) =>
      proxmoxApi.getEntityTasks(entityRef, { vmid, errorsOnly }),
    [proxmoxApi, entityRef, vmid],
  );

  return (
    <ContentLayout
      {...details}
      sendPower={sendPower}
      errorTitle={
        notFound ? `Guest ${vmid} is not part of this entity` : undefined
      }
      navigation={
        <div>
          <Link href={pathname}>All guests of this entity</Link>
        </div>
      }
    >
      {details.value && (
        <GuestDetails
          details={details.value}
          usage={usage}
          guestSystem={
            <GuestSystem details={details.value} fetchInfo={fetchGuestInfo} />
          }
          protection={
            <GuestProtection
              details={details.value}
              fetchProtection={fetchProtection}
            />
          }
          tasks={<TasksCard fetchTasks={fetchTasks} />}
        />
      )}
    </ContentLayout>
  );
}

/**
 * The "Proxmox" tab: everything Proxmox reports about the entity's object.
 * For an entity with several guests, the address says which one is open.
 */
export function ProxmoxContent() {
  const [search] = useSearchParams();
  const member = search.get(MEMBER_PARAM);

  return member && /^[1-9][0-9]*$/.test(member) ? (
    <MemberContent key={member} vmid={Number(member)} />
  ) : (
    <EntityContent />
  );
}
