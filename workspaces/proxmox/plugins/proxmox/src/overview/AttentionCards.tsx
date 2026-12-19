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

import { Card, CardBody, Flex, Link, Skeleton, Text } from '@backstage/ui';
import { useEffect, useRef } from 'react';
import { formatCount } from '../format';
import { useProxmoxCapacity } from '../hooks/useProxmoxCapacity';
import { useProxmoxMaintenance } from '../hooks/useProxmoxMaintenance';
import { useProxmoxReport } from '../hooks/useProxmoxReport';
import { KINDS } from '../reports/InventoryReports';
import { InventoryPaths } from '../routes';
import {
  countFindings,
  countFullStorages,
  countMaintenance,
  FULL_WITHIN_DAYS,
} from './attention';

const GRID = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(min(18rem, 100%), 1fr))',
  gap: 'var(--bui-space-4)',
} as const;

/** What a card says once it has been read. */
type Attention = { count: number; lines: string[] };

/**
 * One thing that may need a person: a count with a line or two of detail,
 * and a link to the tab that has the rows.
 */
function AttentionCard<T>(props: {
  title: string;
  href: string;
  /** What to say when the count is zero. */
  nothing: string;
  state: { value?: T; error?: Error; loading: boolean };
  describe: (value: T) => Attention;
}) {
  const { value, error, loading } = props.state;
  const attention = value === undefined ? undefined : props.describe(value);
  return (
    <Card role="group" aria-label={props.title}>
      <CardBody>
        <Flex direction="column" gap="2">
          <Link href={props.href} variant="body-medium" color="secondary">
            {props.title}
          </Link>
          {!attention && loading && <Skeleton height={32} width="40%" />}
          {!attention && !loading && (
            <>
              <Text variant="body-medium" color="secondary">
                could not be read
              </Text>
              {error && (
                <Text variant="body-small" color="secondary">
                  {error.message}
                </Text>
              )}
            </>
          )}
          {attention && attention.count === 0 && (
            <Text variant="body-medium">{props.nothing}</Text>
          )}
          {attention && attention.count > 0 && (
            <>
              <Text variant="title-medium" color="warning">
                {String(attention.count)}
              </Text>
              {attention.lines.map(line => (
                <Text key={line} variant="body-small">
                  {line}
                </Text>
              ))}
            </>
          )}
        </Flex>
      </CardBody>
    </Card>
  );
}

/**
 * What needs a person, from the reports, the maintenance and the capacity.
 * Each is read when the cards are shown and when `refreshToken` changes,
 * on its own: one that fails says so and leaves the others alone.
 */
export function AttentionCards(props: {
  paths: InventoryPaths;
  /** Changes when the user asks for a refresh. */
  refreshToken: number;
}) {
  const { paths, refreshToken } = props;
  const report = useProxmoxReport();
  const maintenance = useProxmoxMaintenance();
  const capacity = useProxmoxCapacity();

  const refreshes = useRef([
    report.refresh,
    maintenance.refresh,
    capacity.refresh,
  ]);
  refreshes.current = [report.refresh, maintenance.refresh, capacity.refresh];
  const shownWith = useRef(refreshToken);
  useEffect(() => {
    // The first read is made by the hooks themselves.
    if (shownWith.current !== refreshToken) {
      shownWith.current = refreshToken;
      refreshes.current.forEach(refresh => refresh());
    }
  }, [refreshToken]);

  return (
    <div style={GRID}>
      <AttentionCard
        title="Report findings"
        href={paths.view('reports')}
        nothing="No findings"
        state={report}
        describe={value => {
          const { total, kinds } = countFindings(value);
          return {
            count: total,
            lines: kinds
              .slice(0, 2)
              .map(({ kind, count }) => `${count} × ${KINDS[kind].title}`),
          };
        }}
      />
      <AttentionCard
        title="Nodes to maintain"
        href={paths.view('maintenance')}
        nothing="Nothing pending"
        state={maintenance}
        describe={value => {
          const { total, reboot, updates } = countMaintenance(value);
          return {
            count: total,
            lines: [
              ...(reboot > 0
                ? [
                    `${formatCount(reboot, 'node')} ${
                      reboot === 1 ? 'waits' : 'wait'
                    } for a reboot`,
                  ]
                : []),
              ...(updates > 0
                ? [
                    `${formatCount(updates, 'node')} ${
                      updates === 1 ? 'has' : 'have'
                    } updates pending`,
                  ]
                : []),
            ],
          };
        }}
      />
      <AttentionCard
        title="Storages running full"
        href={paths.view('capacity')}
        nothing="All have room"
        state={capacity}
        describe={value => {
          const { full, soon } = countFullStorages(value, Date.now());
          return {
            count: full + soon,
            lines: [
              ...(full > 0 ? [`${full} at 90 % or more`] : []),
              ...(soon > 0
                ? [`${soon} full within ${FULL_WITHIN_DAYS} days`]
                : []),
            ],
          };
        }}
      />
    </div>
  );
}
