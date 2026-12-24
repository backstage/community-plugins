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
  ProxmoxInventory,
  ProxmoxInventoryGuest,
} from '@backstage-community/plugin-proxmox-common';
import { Card, CardBody, CardHeader, Flex, Link, Text } from '@backstage/ui';
import { ReactNode } from 'react';
import { KeyValueList, StatusDot } from '../components/common';
import {
  formatBytes,
  formatCount,
  formatCpu,
  formatDuration,
  formatPercent,
  formatUsage,
  UNAVAILABLE,
} from '../format';
import { InventoryPaths } from '../routes';
import { AmountUsage, CpuUsage, UsageBar, usageLevel } from '../usage/UsageBar';
import { AttentionCards } from './AttentionCards';
import { InstanceHealthCards } from './InstanceHealthCards';
import {
  guestsOfNode,
  Ratio,
  sortNodes,
  summarize,
  topConsumers,
} from './summary';

const SUMMARY_GRID = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(13rem, 1fr))',
  gap: 'var(--bui-space-4)',
} as const;

const NODE_GRID = {
  display: 'grid',
  // Wide enough for a usage with its amounts on one line.
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(28rem, 100%), 1fr))',
  gap: 'var(--bui-space-4)',
} as const;

const TOP_LIST = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--bui-space-3)',
} as const;

const TOP_ROW = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 'var(--bui-space-4)',
} as const;

const NOT_AVAILABLE = (
  <Text variant="body-medium" color="secondary">
    {UNAVAILABLE}
  </Text>
);

/** A figure of the summary, with a link to the list behind it. */
function SummaryCard(props: {
  title: string;
  href?: string;
  children: ReactNode;
}) {
  return (
    <Card role="group" aria-label={props.title}>
      <CardBody>
        <Flex direction="column" gap="2">
          {props.href ? (
            <Link href={props.href} variant="body-medium" color="secondary">
              {props.title}
            </Link>
          ) : (
            <Text variant="body-medium" color="secondary">
              {props.title}
            </Text>
          )}
          {props.children}
        </Flex>
      </CardBody>
    </Card>
  );
}

/** "2 / 3", marked when it matters that not all are there. */
function RatioValue(props: { ratio: Ratio; missing?: string }) {
  const { count, total } = props.ratio;
  const short = props.missing !== undefined && count < total;
  return (
    <>
      <Text variant="title-medium" color={short ? 'warning' : undefined}>
        {`${count} / ${total}`}
      </Text>
      {short && (
        <Text variant="body-small" color="warning">
          {`${total - count} ${props.missing}`}
        </Text>
      )}
    </>
  );
}

/**
 * A usage of the summary: the percentage large, as the counts are, and the
 * bar with the amounts below, where a card is too narrow for one line.
 */
function UsageValue(props: {
  fraction: number;
  label: string;
  /** The whole value, for example `25 % - 18 GiB of 72 GiB`. */
  text: string;
  /** What the percentage is of, for example `18 GiB of 72 GiB`. */
  amount: string;
}) {
  const level = usageLevel(Math.min(Math.max(props.fraction, 0), 1));
  return (
    <>
      <Text
        variant="title-medium"
        color={level === 'normal' ? undefined : level}
      >
        {formatPercent(props.fraction)}
      </Text>
      <UsageBar
        fraction={props.fraction}
        label={props.label}
        text={props.text}
        shortText={props.amount}
      />
    </>
  );
}

/** The guests that use the most of something, with what they use. */
function TopList(props: {
  title: string;
  guests: ProxmoxInventoryGuest[];
  paths: InventoryPaths;
  usage: (guest: ProxmoxInventoryGuest) => ReactNode;
}) {
  return (
    <Card role="group" aria-label={props.title}>
      <CardHeader>
        <Text variant="body-medium" color="secondary">
          {props.title}
        </Text>
      </CardHeader>
      <CardBody>
        <ol style={TOP_LIST}>
          {props.guests.map(guest => (
            <li key={`${guest.instance}/${guest.vmid}`} style={TOP_ROW}>
              <Flex direction="column" gap="0" style={{ minWidth: 0 }}>
                <Link
                  href={props.paths.guest(guest.instance, guest.vmid)}
                  variant="body-medium"
                >
                  {guest.name ?? String(guest.vmid)}
                </Link>
                <Text variant="body-small" color="secondary">
                  {`${guest.vmid} on ${guest.node}`}
                </Text>
              </Flex>
              {props.usage(guest)}
            </li>
          ))}
        </ol>
      </CardBody>
    </Card>
  );
}

/**
 * The overview of the Proxmox page: the inventory in a few figures, and a
 * card per node. Everything is computed from the inventory the lists show.
 */
export function InventoryOverview(props: {
  inventory: ProxmoxInventory;
  paths: InventoryPaths;
  /** Changes when the user asks for a refresh. */
  refreshToken?: number;
  /** What the signed-in user owns things as: themselves and their groups. */
  ownership?: string[];
}) {
  const { inventory, paths } = props;
  const summary = summarize(inventory, props.ownership);
  const nodes = sortNodes(inventory.nodes);
  const byCpu = topConsumers(inventory.guests, 'cpu');
  const byMemory = topConsumers(inventory.guests, 'memory');

  return (
    <Flex direction="column" gap="6">
      <div style={SUMMARY_GRID}>
        <SummaryCard title="Nodes online" href={paths.view('nodes')}>
          <RatioValue ratio={summary.nodes} missing="not online" />
        </SummaryCard>
        <SummaryCard
          title="Virtual machines running"
          href={paths.view('guests', '?type=vm')}
        >
          <RatioValue ratio={summary.vms} />
        </SummaryCard>
        <SummaryCard
          title="Containers running"
          href={paths.view('guests', '?type=container')}
        >
          <RatioValue ratio={summary.containers} />
        </SummaryCard>
        {summary.mine.total > 0 && (
          <SummaryCard
            title="Owned by my teams"
            href={paths.view('guests', '?owner=mine')}
          >
            <RatioValue ratio={summary.mine} />
            <Text variant="body-small" color="secondary">
              running
            </Text>
          </SummaryCard>
        )}
        <SummaryCard title="CPU in use">
          {summary.cpu ? (
            <UsageValue
              fraction={summary.cpu.fraction}
              label="CPU"
              text={formatCpu(summary.cpu.fraction, summary.cpu.cpus)}
              amount={`of ${formatCount(summary.cpu.cpus, 'CPU')}`}
            />
          ) : (
            NOT_AVAILABLE
          )}
        </SummaryCard>
        <SummaryCard title="Memory in use">
          {summary.memory && summary.memory.total > 0 ? (
            <UsageValue
              fraction={summary.memory.used / summary.memory.total}
              label="Memory"
              text={formatUsage(summary.memory)}
              amount={`${formatBytes(summary.memory.used)} of ${formatBytes(
                summary.memory.total,
              )}`}
            />
          ) : (
            NOT_AVAILABLE
          )}
        </SummaryCard>
        <SummaryCard title="Storage used" href={paths.view('storages')}>
          {summary.storage && summary.storage.total > 0 ? (
            <UsageValue
              fraction={summary.storage.used / summary.storage.total}
              label="Storage"
              text={formatUsage(summary.storage)}
              amount={`${formatBytes(summary.storage.used)} of ${formatBytes(
                summary.storage.total,
              )}`}
            />
          ) : (
            NOT_AVAILABLE
          )}
        </SummaryCard>
        <SummaryCard title="Instances reachable" href={paths.view('instances')}>
          <RatioValue ratio={summary.instances} missing="not reachable" />
        </SummaryCard>
      </div>

      <Flex direction="column" gap="3">
        <Text as="h2" variant="title-small">
          Needs attention
        </Text>
        <AttentionCards paths={paths} refreshToken={props.refreshToken ?? 0} />
      </Flex>

      {inventory.instances.length > 0 && (
        <Flex direction="column" gap="3">
          <Text as="h2" variant="title-small">
            Instances
          </Text>
          <InstanceHealthCards
            instances={inventory.instances}
            paths={paths}
            refreshToken={props.refreshToken ?? 0}
          />
        </Flex>
      )}

      {(byCpu.length > 0 || byMemory.length > 0) && (
        <Flex direction="column" gap="3">
          <Text as="h2" variant="title-small">
            Top consumers
          </Text>
          <div style={NODE_GRID}>
            {byCpu.length > 0 && (
              <TopList
                title="Most CPU in use"
                guests={byCpu}
                paths={paths}
                usage={guest => <CpuUsage cpu={guest.cpu} cpus={guest.cpus} />}
              />
            )}
            {byMemory.length > 0 && (
              <TopList
                title="Most memory in use"
                guests={byMemory}
                paths={paths}
                usage={guest => (
                  <AmountUsage usage={guest.memory} label="Memory" />
                )}
              />
            )}
          </div>
        </Flex>
      )}

      <Flex direction="column" gap="3">
        <Text as="h2" variant="title-small">
          Nodes
        </Text>
        {nodes.length === 0 && (
          <Text color="secondary">No node is listed.</Text>
        )}
        <div style={NODE_GRID}>
          {nodes.map(node => {
            // A node the cluster knows nothing about may still report figures.
            const online = node.status !== 'offline';
            const guests = guestsOfNode(inventory.guests, node);
            return (
              <Card
                key={`${node.instance}/${node.node}`}
                role="group"
                aria-label={`Node ${node.node} of ${node.connectionTitle}`}
              >
                <CardHeader>
                  <Flex justify="between" align="start" gap="3">
                    <Flex direction="column" gap="1">
                      <Link
                        href={paths.node(node.instance, node.node)}
                        variant="title-x-small"
                      >
                        {node.node}
                      </Link>
                      <Text variant="body-small" color="secondary">
                        {node.connectionTitle}
                      </Text>
                    </Flex>
                    <StatusDot status={node.status} />
                  </Flex>
                </CardHeader>
                <CardBody>
                  <KeyValueList
                    items={[
                      {
                        label: 'CPU',
                        value: online ? (
                          <CpuUsage cpu={node.cpu} cpus={node.cpus} />
                        ) : (
                          NOT_AVAILABLE
                        ),
                      },
                      {
                        label: 'Memory',
                        value:
                          online && node.memory ? (
                            <AmountUsage usage={node.memory} label="Memory" />
                          ) : (
                            NOT_AVAILABLE
                          ),
                      },
                      {
                        label: 'Root filesystem',
                        value:
                          online && node.disk ? (
                            <AmountUsage
                              usage={node.disk}
                              label="Root filesystem"
                            />
                          ) : (
                            NOT_AVAILABLE
                          ),
                      },
                      {
                        label: 'Uptime',
                        value:
                          online && node.uptime !== undefined ? (
                            <Text variant="body-medium">
                              {formatDuration(node.uptime)}
                            </Text>
                          ) : (
                            NOT_AVAILABLE
                          ),
                      },
                      {
                        label: 'Guests',
                        value: (
                          <Text variant="body-medium">
                            {`${guests.count} of ${guests.total} running`}
                          </Text>
                        ),
                      },
                    ]}
                  />
                </CardBody>
              </Card>
            );
          })}
        </div>
      </Flex>
    </Flex>
  );
}
