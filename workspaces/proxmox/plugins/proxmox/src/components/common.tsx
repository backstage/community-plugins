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
  ProxmoxEntityDetails,
  ProxmoxGuestGroupSelector,
} from '@backstage-community/plugin-proxmox-common';
import {
  Alert,
  Button,
  ButtonIcon,
  Flex,
  HeaderMetadataStatus,
  HeaderMetadataStatusProps,
  Link,
  Skeleton,
  Text,
} from '@backstage/ui';
import { RiExternalLinkLine, RiRefreshLine } from '@remixicon/react';
import { Fragment, ReactNode } from 'react';
import { UNAVAILABLE } from '../format';

/** What kind of Proxmox object the details are about. */
export function describeKind(details: ProxmoxEntityDetails): string {
  switch (details.type) {
    case 'vm':
      return 'Virtual machine';
    case 'container':
      return 'Container';
    case 'guests':
      return 'Guests';
    case 'node':
      return 'Node';
    default:
      return 'Proxmox VE instance';
  }
}

/**
 * How a group of guests is defined: `101, 102`, `tagged shop`,
 * `in pool pool-prod`, or `tagged shop or db in pool pool-prod`.
 */
export function describeSelector(selector: ProxmoxGuestGroupSelector): string {
  if (selector.vmids) {
    return selector.vmids.join(', ');
  }
  return [
    selector.tags?.length ? `tagged ${selector.tags.join(' or ')}` : undefined,
    selector.pool ? `in pool ${selector.pool}` : undefined,
  ]
    .filter(Boolean)
    .join(' ');
}

/** The name of the object: `web-01 (100)`, `pve1`, or the connection title. */
export function describeName(details: ProxmoxEntityDetails): string {
  switch (details.type) {
    case 'vm':
    case 'container':
      return details.name
        ? `${details.name} (${details.vmid})`
        : String(details.vmid);
    case 'guests':
      return describeSelector(details.selector);
    case 'node':
      return details.node;
    default:
      return details.connectionTitle;
  }
}

/** The reason a request failed, preferring what the backend said. */
export function errorMessage(error: Error): string {
  const fromBackend = (error as { body?: { error?: { message?: string } } })
    .body?.error?.message;
  return fromBackend || error.message || 'Unknown error';
}

/** Keeps short inline content, such as a text and its icon, on one line. */
export const INLINE_ROW = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--bui-space-2)',
} as const;

const STATUS_COLORS: Record<string, 'secondary' | 'success' | 'danger'> = {
  stopped: 'secondary',
  running: 'success',
  online: 'success',
  offline: 'danger',
};

/** A status as Proxmox reports it, colored by what it means. */
export function StatusTag(props: { status: string }) {
  const { status } = props;
  return (
    <Text
      variant="body-medium"
      color={STATUS_COLORS[status] ?? 'warning'}
      weight="bold"
    >
      {status}
    </Text>
  );
}

const DOT_COLORS: Record<string, HeaderMetadataStatusProps['color']> = {
  running: 'success',
  online: 'success',
  available: 'success',
  stopped: 'info',
  offline: 'danger',
  unavailable: 'danger',
};

/**
 * A status with a colored circle in front, as page headers and the status
 * columns of tables show it.
 */
export function StatusDot(props: { status: string }) {
  return (
    <HeaderMetadataStatus
      label={props.status}
      color={DOT_COLORS[props.status] ?? 'warning'}
    />
  );
}

/** A value, or a muted note when Proxmox does not report it. */
export function Value(props: { children: string | undefined }) {
  const value = props.children;
  if (value === undefined || value === '' || value === UNAVAILABLE) {
    return (
      <Text variant="body-medium" color="secondary">
        {UNAVAILABLE}
      </Text>
    );
  }
  return (
    <Text variant="body-medium" style={{ overflowWrap: 'anywhere' }}>
      {value}
    </Text>
  );
}

/** An entry of a {@link KeyValueList}; entries without a value are left out. */
export type KeyValue = {
  label: string;
  value: ReactNode;
};

/** A list of labelled values. */
export function KeyValueList(props: { items: Array<KeyValue | undefined> }) {
  const items = props.items.filter((item): item is KeyValue => Boolean(item));
  return (
    <dl
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(8rem, max-content) 1fr',
        columnGap: 'var(--bui-space-6)',
        rowGap: 'var(--bui-space-2)',
        margin: 0,
      }}
    >
      {items.map(item => (
        <Fragment key={item.label}>
          <Text as="div" variant="body-medium" color="secondary">
            <dt>{item.label}</dt>
          </Text>
          <dd style={{ margin: 0, minWidth: 0 }}>
            {typeof item.value === 'string' ? (
              <Value>{item.value}</Value>
            ) : (
              item.value
            )}
          </dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** Reads the details again; shows a spinner while that happens. */
export function RefreshButton(props: {
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <ButtonIcon
      aria-label="Refresh Proxmox details"
      variant="tertiary"
      size="small"
      icon={<RiRefreshLine />}
      isPending={props.loading}
      onPress={props.onRefresh}
    />
  );
}

/** A link to the object in the Proxmox web interface. */
export function ProxmoxLink(props: { href: string }) {
  return (
    <Link href={props.href} target="_blank" rel="noopener noreferrer">
      Open in Proxmox VE
      <RiExternalLinkLine
        size={16}
        aria-hidden
        style={{ verticalAlign: 'text-bottom', marginLeft: 4 }}
      />
    </Link>
  );
}

/**
 * A link that opens the console of a running guest, or the shell of a node,
 * in the Proxmox web interface. Nothing when there is none to open.
 */
export function ConsoleLink(props: { details: ProxmoxEntityDetails }) {
  const { details } = props;
  if (!('consoleUrl' in details) || !details.consoleUrl) {
    return null;
  }
  return (
    <Link href={details.consoleUrl} target="_blank" rel="noopener noreferrer">
      {details.type === 'node' ? 'Open shell' : 'Open console'}
      <RiExternalLinkLine
        size={16}
        aria-hidden
        style={{ verticalAlign: 'text-bottom', marginLeft: 4 }}
      />
    </Link>
  );
}

/** Shown in place of the values until the first result arrives. */
export function DetailsSkeleton(props: { rows?: number }) {
  return (
    <Flex
      direction="column"
      gap="3"
      role="progressbar"
      aria-label="Loading Proxmox details"
    >
      {Array.from({ length: props.rows ?? 5 }, (_, index) => (
        <Skeleton key={index} height={18} width={index % 2 ? '45%' : '70%'} />
      ))}
    </Flex>
  );
}

/** Whether the backend refused a request because the user may not make it. */
export function isNotAllowed(error: Error | undefined): boolean {
  const failed = error as
    | { response?: { status?: number }; body?: { error?: { name?: string } } }
    | undefined;
  return (
    failed?.response?.status === 403 ||
    failed?.body?.error?.name === 'NotAllowedError'
  );
}

/**
 * Shown in place of inventory data the user may not see: all of it, or the
 * one resource a page is about.
 */
export function InventoryNotAllowed(props: {
  error: Error;
  /** The resource of the page; the inventory as a whole when left out. */
  what?: string;
}) {
  return (
    <Alert
      status="warning"
      icon
      title={
        props.what
          ? `You are not allowed to view this Proxmox ${props.what}`
          : 'You are not allowed to view the Proxmox inventory'
      }
      description={`${errorMessage(props.error).replace(
        /\.$/,
        '',
      )}. Ask an administrator of this portal for access.`}
    />
  );
}

/** Shown in place of the values when they could not be read. */
export function DetailsError(props: {
  error: Error;
  loading: boolean;
  onRetry: () => void;
  /** What could not be loaded; the Proxmox details by default. */
  title?: string;
}) {
  return (
    <Alert
      status="danger"
      icon
      title={props.title ?? 'The Proxmox details could not be loaded'}
      description={errorMessage(props.error)}
      customActions={
        <Button
          variant="secondary"
          size="small"
          isPending={props.loading}
          onPress={props.onRetry}
        >
          Retry
        </Button>
      }
    />
  );
}
