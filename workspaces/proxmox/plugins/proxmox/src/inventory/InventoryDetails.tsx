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
import { Container, Flex, Header, Text } from '@backstage/ui';
import { ProxmoxEntityDetails } from '@backstage-community/plugin-proxmox-common';
import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import {
  describeKind,
  describeName,
  DetailsError,
  DetailsSkeleton,
  ProxmoxLink,
  RefreshButton,
} from '../components/common';
import { GuestDetails } from '../components/GuestDetails';
import { InstanceDetails } from '../components/InstanceDetails';
import { NodeDetails } from '../components/NodeDetails';
import { usePolledValue } from '../hooks/usePolledValue';
import { EntityLinks } from './EntityLinks';
import { useInventoryPaths } from './useInventoryPaths';

/** Which kind of resource a details page shows. */
export type InventoryDetailsKind = 'instance' | 'node' | 'guest';

const WHAT: Record<InventoryDetailsKind, string> = {
  instance: 'instance',
  node: 'node',
  guest: 'virtual machine or container',
};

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

  const { value, error, loading, refresh } = usePolledValue(
    useCallback((): Promise<ProxmoxEntityDetails> => {
      if (kind === 'guest') {
        return proxmoxApi.getGuestDetails(instance, vmid);
      }
      return kind === 'node'
        ? proxmoxApi.getNodeDetails(instance, node)
        : proxmoxApi.getInstanceDetails(instance);
    }, [proxmoxApi, kind, instance, node, vmid]),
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
            customActions={
              <Flex align="center" gap="3">
                {value && <ProxmoxLink href={value.webUrl} />}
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

              {value && 'vmid' in value && <GuestDetails details={value} />}
              {value?.type === 'node' && (
                <NodeDetails
                  details={value}
                  guestHref={guest => paths.guest(instance, guest.vmid)}
                />
              )}
              {value?.type === 'instance' && (
                <InstanceDetails
                  details={value}
                  nodeHref={item => paths.node(instance, item.node)}
                />
              )}

              {!value && error && (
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
