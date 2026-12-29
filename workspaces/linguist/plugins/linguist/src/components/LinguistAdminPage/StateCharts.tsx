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

import { Card, CardBody, CardHeader, Flex, Grid, Text } from '@backstage/ui';
import {
  LinguistAdminConfig,
  LinguistEntityCounts,
} from '@backstage-community/plugin-linguist-common';
import { formatDuration, percent } from './format';
import styles from './LinguistAdminPage.module.css';

type StateKey = 'processed' | 'pending' | 'stale';

const STATES: Array<{ key: StateKey; label: string; accent: string }> = [
  { key: 'processed', label: 'Processed', accent: styles.accentProcessed },
  { key: 'pending', label: 'Pending', accent: styles.accentPending },
  { key: 'stale', label: 'Stale', accent: styles.accentStale },
];

const StatCard = ({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: number;
  detail: string;
  accent: string;
}) => (
  <Card className={`${styles.card} ${styles.stat} ${accent}`}>
    <CardBody>
      <Text as="p" variant="body-small" weight="bold" color="secondary">
        {label}
      </Text>
      <Text as="p" variant="title-large" className={styles.statValue}>
        {value}
      </Text>
      <Text as="p" variant="body-small" color="secondary">
        {detail}
      </Text>
    </CardBody>
  </Card>
);

/** Four stat cards that explain what each count means. */
export const StatCards = ({
  counts,
  config,
}: {
  counts: LinguistEntityCounts;
  config: LinguistAdminConfig;
}) => {
  const age = formatDuration(config.age);
  const share = (n: number) => `${percent(n, counts.total)}% of entities`;
  return (
    <Grid.Root columns={{ initial: '1', sm: '2', lg: '4' }} gap="4">
      <StatCard
        label="Tracked entities"
        value={counts.total}
        detail={`${config.kind.join(', ')} entities in the catalog`}
        accent={styles.accentTotal}
      />
      <StatCard
        label="Processed"
        value={counts.processed}
        detail={`${share(counts.processed)} have language data`}
        accent={styles.accentProcessed}
      />
      <StatCard
        label="Pending"
        value={counts.pending}
        detail={`${share(counts.pending)} wait for a run`}
        accent={styles.accentPending}
      />
      <StatCard
        label="Stale"
        value={counts.stale}
        detail={
          age
            ? `${share(counts.stale)} are older than ${age}`
            : 'Refresh age is not set, so nothing goes stale'
        }
        accent={styles.accentStale}
      />
    </Grid.Root>
  );
};

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Donut chart of entity states with a legend. */
export const StateChart = ({ counts }: { counts: LinguistEntityCounts }) => {
  let offset = 0;
  const arcs = STATES.map(s => {
    const length = counts.total
      ? (counts[s.key] / counts.total) * CIRCUMFERENCE
      : 0;
    const arc = { ...s, length, offset };
    offset += length;
    return arc;
  });

  return (
    <Card className={styles.card}>
      <CardHeader>
        <Text as="h2" variant="title-x-small" weight="bold">
          Processing state
        </Text>
        <Text as="p" variant="body-small" color="secondary">
          Share of tracked entities in each state
        </Text>
      </CardHeader>
      <CardBody>
        {counts.total === 0 ? (
          <Text as="p" variant="body-small" color="secondary">
            No entities are tracked yet. Linguist adds matching catalog entities
            on its next scheduled run.
          </Text>
        ) : (
          <Flex align="center" gap="6" className={styles.chartRow}>
            <svg
              className={styles.donut}
              viewBox="0 0 140 140"
              role="img"
              aria-label={`${counts.processed} processed, ${counts.pending} pending and ${counts.stale} stale of ${counts.total} entities`}
            >
              <circle
                className={styles.donutTrack}
                cx="70"
                cy="70"
                r={RADIUS}
              />
              {arcs
                .filter(a => a.length > 0)
                .map(a => (
                  <circle
                    key={a.key}
                    className={`${styles.donutArc} ${a.accent}`}
                    cx="70"
                    cy="70"
                    r={RADIUS}
                    strokeDasharray={`${a.length} ${CIRCUMFERENCE - a.length}`}
                    strokeDashoffset={-a.offset}
                  />
                ))}
              <text x="70" y="66" className={styles.donutValue}>
                {percent(counts.processed, counts.total)}%
              </text>
              <text x="70" y="86" className={styles.donutLabel}>
                processed
              </text>
            </svg>
            <ul className={styles.legend}>
              {STATES.map(s => (
                <li key={s.key} className={styles.legendItem}>
                  <span
                    className={`${styles.legendSwatch} ${s.accent}`}
                    aria-hidden
                  />
                  <Text variant="body-medium">{s.label}</Text>
                  <Text variant="body-medium" color="secondary">
                    {`${counts[s.key]} (${percent(
                      counts[s.key],
                      counts.total,
                    )}%)`}
                  </Text>
                </li>
              ))}
            </ul>
          </Flex>
        )}
      </CardBody>
    </Card>
  );
};
