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

import { BreadcrumbEntry, useApi } from '@backstage/frontend-plugin-api';
import {
  Container,
  Flex,
  Header,
  HeaderMetadataItem,
  HeaderTag,
  Link,
  Text,
} from '@backstage/ui';
import {
  ProxmoxEntityDetails,
  ProxmoxPowerAction,
  ProxmoxUsageHistory,
  ProxmoxUsageTimeframe,
  proxmoxInventoryReadPermission,
} from '@backstage-community/plugin-proxmox-common';
import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import {
  ConsoleLink,
  describeKind,
  describeName,
  DetailsError,
  DetailsSkeleton,
  InventoryNotAllowed,
  isNotAllowed,
  ProxmoxLink,
  RefreshButton,
  StatusDot,
} from '../components/common';
import { GuestDetails } from '../components/GuestDetails';
import { GuestSystem } from '../guestInfo/GuestSystem';
import { GuestProtection } from '../protection/GuestProtection';
import { InstanceHealthCard } from '../health/InstanceHealthCard';
import { TasksCard } from '../tasks/TasksCard';
import { InstanceDetails } from '../components/InstanceDetails';
import { NodeDetails } from '../components/NodeDetails';
import { LIVE_INTERVAL_MS, usePolledValue } from '../hooks/usePolledValue';
import { usePowerControl } from '../power/usePowerControl';
import { useUsageSection } from '../usage/useUsage';
import { EntityLinks } from './EntityLinks';
import { InventoryPaths } from '../routes';
import { useInventoryPaths } from './useInventoryPaths';

/** Which kind of resource a details page shows. */
export type InventoryDetailsKind = 'instance' | 'node' | 'guest';

const WHAT: Record<InventoryDetailsKind, string> = {
  instance: 'instance',
  node: 'node',
  guest: 'virtual machine or container',
};

function status(label: string): HeaderMetadataItem {
  return {
    label: 'Status',
    value: <StatusDot status={label} />,
  };
}

/**
 * What the header says about a resource below its title: the status, and
 * where the resource is, with links to the pages of the instance and node.
 */
function headerMetadata(
  details: ProxmoxEntityDetails,
  paths: InventoryPaths,
): HeaderMetadataItem[] {
  // An instance has no status of its own; it was read, so it is available.
  if (details.type === 'instance' || details.type === 'guests') {
    return [status('available')];
  }
  const items = [
    status(details.status),
    {
      label: 'Connection',
      value: (
        <Link href={paths.instance(details.instance)}>
          {details.connectionTitle}
        </Link>
      ),
    },
  ];
  if (details.type !== 'node') {
    items.push({
      label: 'Node',
      value: (
        <Link href={paths.node(details.instance, details.node)}>
          {details.node}
        </Link>
      ),
    });
  }
  return items;
}

/** The tags of a guest; each opens the list of the guests that have it. */
function headerTags(
  details: ProxmoxEntityDetails,
  paths: InventoryPaths,
): HeaderTag[] | undefined {
  if (!('vmid' in details) || details.tags.length === 0) {
    return undefined;
  }
  return details.tags.map(tag => ({
    label: tag,
    href: paths.view('guests', `?tag=${encodeURIComponent(tag)}`),
  }));
}

const INVENTORY_READ = [proxmoxInventoryReadPermission.name];

/**
 * The page of a single instance, node, virtual machine or container, whether
 * or not a catalog entity refers to it.
 */
export function InventoryDetails(props: { kind: InventoryDetailsKind }) {
  const { kind } = props;
  const params = useParams();
  const instance = params.instance ?? '';
  const node = params.node ?? '';
  const vmid = Number(params.vmid);
  const proxmoxApi = useApi(proxmoxApiRef);
  const paths = useInventoryPaths();

  const {
    value: read,
    error,
    loading,
    refresh,
  } = usePolledValue(
    useCallback((): Promise<ProxmoxEntityDetails> => {
      if (kind === 'guest') {
        return proxmoxApi.getGuestDetails(instance, vmid);
      }
      return kind === 'node'
        ? proxmoxApi.getNodeDetails(instance, node)
        : proxmoxApi.getInstanceDetails(instance);
    }, [proxmoxApi, kind, instance, node, vmid]),
    // The graphs move with every reading, so the page reads often.
    { intervalMs: LIVE_INTERVAL_MS, needs: INVENTORY_READ },
  );
  // What was read before is not shown to someone who may no longer see it.
  const refused = isNotAllowed(error);
  const value = refused ? undefined : read;
  const usage = useUsageSection(
    `${kind}/${instance}/${node}/${vmid}`,
    value,
    useCallback(
      (timeframe: ProxmoxUsageTimeframe): Promise<ProxmoxUsageHistory> => {
        if (kind === 'guest') {
          return proxmoxApi.getGuestUsageHistory(instance, vmid, timeframe);
        }
        return kind === 'node'
          ? proxmoxApi.getNodeUsageHistory(instance, node, timeframe)
          : proxmoxApi.getInstanceUsageHistory(instance, timeframe);
      },
      [proxmoxApi, kind, instance, node, vmid],
    ),
    proxmoxInventoryReadPermission.name,
  );

  const fetchGuestInfo = useCallback(
    () => proxmoxApi.getGuestInfo(instance, vmid),
    [proxmoxApi, instance, vmid],
  );
  const fetchProtection = useCallback(
    () => proxmoxApi.getGuestProtection(instance, vmid),
    [proxmoxApi, instance, vmid],
  );
  const fetchHealth = useCallback(
    () => proxmoxApi.getInstanceHealth(instance),
    [proxmoxApi, instance],
  );
  const fetchTasks = useCallback(
    (errorsOnly: boolean) =>
      kind === 'node'
        ? proxmoxApi.getNodeTasks(instance, node, { errorsOnly })
        : proxmoxApi.getGuestTasks(instance, vmid, { errorsOnly }),
    [proxmoxApi, kind, instance, node, vmid],
  );

  const power = usePowerControl(
    value,
    useCallback(
      (action: ProxmoxPowerAction) =>
        proxmoxApi.setGuestPower(instance, vmid, action),
      [proxmoxApi, instance, vmid],
    ),
    refresh,
  );

  const title = value
    ? `${describeKind(value)} ${describeName(value)}`
    : `Proxmox ${WHAT[kind]}`;

  // Where the resource is: its instance and, for a guest, its node. The
  // header of the page renders the entries as breadcrumbs.
  const guestNode = value && 'vmid' in value ? value.node : undefined;
  const instanceEntry =
    kind !== 'instance'
      ? {
          label: value?.connectionTitle ?? instance,
          href: paths.instance(instance),
        }
      : undefined;
  const nodeEntry = guestNode
    ? { label: guestNode, href: paths.node(instance, guestNode) }
    : undefined;
  let self = paths.instance(instance);
  if (kind === 'node') {
    self = paths.node(instance, node);
  } else if (kind === 'guest') {
    self = paths.guest(instance, vmid);
  }

  return (
    <BreadcrumbEntry entry={instanceEntry}>
      <BreadcrumbEntry entry={nodeEntry}>
        <BreadcrumbEntry entry={{ label: title, href: self }}>
          {/* The header brings its own inset, so it sits next to the container. */}
          <Header
            title={title}
            tags={value && headerTags(value, paths)}
            metadata={value && headerMetadata(value, paths)}
            customActions={
              <Flex align="center" gap="3">
                {value && <ConsoleLink details={value} />}
                {value && <ProxmoxLink href={value.webUrl} />}
                {power.menu}
                <RefreshButton loading={loading} onRefresh={refresh} />
              </Flex>
            }
          />
          <Container>
            <Flex direction="column" gap="4">
              {value && (
                <Flex gap="2" align="start">
                  <Text color="secondary">Catalog:</Text>
                  <EntityLinks entityRefs={value.entityRefs} />
                </Flex>
              )}

              {power.feedback}

              {value && 'vmid' in value && (
                <GuestDetails
                  details={value}
                  usage={usage}
                  guestSystem={
                    <GuestSystem details={value} fetchInfo={fetchGuestInfo} />
                  }
                  protection={
                    <GuestProtection
                      details={value}
                      fetchProtection={fetchProtection}
                    />
                  }
                  tasks={<TasksCard fetchTasks={fetchTasks} />}
                />
              )}
              {value?.type === 'node' && (
                <NodeDetails
                  details={value}
                  usage={usage}
                  tasks={<TasksCard fetchTasks={fetchTasks} />}
                  guestHref={guest => paths.guest(instance, guest.vmid)}
                />
              )}
              {value?.type === 'instance' && (
                <InstanceDetails
                  details={value}
                  usage={usage}
                  health={<InstanceHealthCard fetchHealth={fetchHealth} />}
                  nodeHref={item => paths.node(instance, item.node)}
                />
              )}

              {error && refused && (
                <InventoryNotAllowed error={error} what={WHAT[kind]} />
              )}
              {!value && error && !refused && (
                <DetailsError
                  title={`This Proxmox ${WHAT[kind]} could not be loaded`}
                  error={error}
                  loading={loading}
                  onRetry={refresh}
                />
              )}
              {!value && !error && <DetailsSkeleton rows={8} />}
            </Flex>
          </Container>
        </BreadcrumbEntry>
      </BreadcrumbEntry>
    </BreadcrumbEntry>
  );
}
