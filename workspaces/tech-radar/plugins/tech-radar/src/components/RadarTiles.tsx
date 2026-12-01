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

import { Link as RouterLink } from 'react-router-dom';
import { Card, CardBody, Flex, Tag, TagGroup, Text } from '@backstage/ui';
import { RiFileList2Line, RiRadarLine } from '@remixicon/react';
import type { TechRadarSummary } from '@backstage-community/plugin-tech-radar-common';
import styles from './RadarTiles.module.css';

function formatCreated(iso?: string): string | undefined {
  if (!iso) {
    return undefined;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  const diffMinutes = (date.getTime() - Date.now()) / 60_000;
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  if (Math.abs(diffMinutes) < 60) {
    return formatter.format(Math.round(diffMinutes), 'minute');
  }
  const diffHours = diffMinutes / 60;
  if (Math.abs(diffHours) < 24) {
    return formatter.format(Math.round(diffHours), 'hour');
  }
  const diffDays = diffHours / 24;
  if (Math.abs(diffDays) < 30) {
    return formatter.format(Math.round(diffDays), 'day');
  }
  const diffMonths = diffDays / 30;
  if (Math.abs(diffMonths) < 12) {
    return formatter.format(Math.round(diffMonths), 'month');
  }
  return formatter.format(Math.round(diffDays / 365), 'year');
}

interface RadarTilesProps {
  radars: TechRadarSummary[];
  /**
   * Returns the link target for a radar, usually a route-built URL.
   */
  getRadarHref: (radar: TechRadarSummary) => string;
}

/**
 * Card grid listing all radars as tiles: icon + title with a managed-status
 * chip, description, and a meta row. Editing and deleting happen from the
 * radar detail page's action menu.
 */
export function RadarTiles({ radars, getRadarHref }: RadarTilesProps) {
  return (
    <div className={styles.grid}>
      {radars.map(radar => {
        const managed = radar.managedBy === 'database';
        const created = formatCreated(radar.createdAt);
        return (
          <div key={radar.id} className={styles.cardWrap}>
            <RouterLink
              to={getRadarHref(radar)}
              aria-label={radar.title}
              className={styles.card}
              data-testid={`tech-radar-tiles-${radar.id}`}
            >
              <Card>
                <CardBody>
                  <Flex direction="column" gap="2">
                    <Flex align="center" gap="2" className={styles.titleRow}>
                      <RiRadarLine size={16} className={styles.titleIcon} />
                      <Text as="h3" variant="body-medium" weight="bold">
                        {radar.title}
                      </Text>
                      <TagGroup>
                        <Tag
                          size="small"
                          icon={
                            <span
                              className={
                                managed ? styles.activeDot : styles.configDot
                              }
                            />
                          }
                        >
                          {managed ? 'UI managed' : 'Config'}
                        </Tag>
                      </TagGroup>
                    </Flex>
                    {radar.description && (
                      <Text variant="body-small" color="secondary">
                        {radar.description}
                      </Text>
                    )}
                    {(radar.entryCount !== undefined || created) && (
                      <Flex
                        justify="between"
                        align="center"
                        className={styles.metaRow}
                      >
                        {radar.entryCount !== undefined ? (
                          <Flex align="center" gap="1">
                            <RiFileList2Line
                              size={14}
                              className={styles.metaIcon}
                            />
                            <Text variant="body-x-small" color="secondary">
                              {radar.entryCount}{' '}
                              {radar.entryCount === 1 ? 'entry' : 'entries'}
                            </Text>
                          </Flex>
                        ) : (
                          <span />
                        )}
                        {created && (
                          <Text variant="body-x-small" color="secondary">
                            Created {created}
                          </Text>
                        )}
                      </Flex>
                    )}
                  </Flex>
                </CardBody>
              </Card>
            </RouterLink>
          </div>
        );
      })}
    </div>
  );
}
