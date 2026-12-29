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
import type { Quadrant, Ring } from '../../types';

import { Radar } from '../RadarPlot/Radar';
import { cn } from '../../util/cn';

import color from 'color';
import { Box, Flex, Link, Text } from '@backstage/ui';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { techRadarTranslationRef } from '../../translations';

import styles from './RingLegend.module.css';

type Props = Readonly<{
  highlighted?: string;
  quadrants: Quadrant[];
  rings: Ring[];
}>;

export const RingLegend = (props: Props) => {
  const { t } = useTranslationRef(techRadarTranslationRef);
  const { highlighted, quadrants, rings } = props;

  return (
    <Flex direction="column" gap="2">
      {rings.map(({ id, name, color: ringColor, description }) => {
        const textColor = color(ringColor).hex();
        const isHighlighted = highlighted === id;

        return (
          <Flex
            align="start"
            gap="4"
            p="2"
            className={cn(styles.ringItem, isHighlighted && styles.highlighted)}
            key={id}
          >
            <Box
              p="2"
              className={styles.radarPreview}
              style={{ flexBasis: '10%' }}
            >
              <Radar
                highlightRing={id}
                isInLegend
                quadrants={quadrants}
                rings={rings}
              />
            </Box>

            <Box className={styles.description} style={{ flex: 1 }}>
              <h3 className={styles.title} style={{ color: textColor }}>
                {name}
              </h3>
              <Text as="p" className={styles.text}>
                {description ? (
                  description
                ) : (
                  <>
                    {t('ringLegend.missingDescription')}{' '}
                    <Link
                      target="_blank"
                      href="https://github.com/backstage/community-plugins/blob/main/workspaces/tech-radar/plugins/tech-radar/README.md#ring"
                    >
                      {t('ringLegend.schemaHelp')}
                    </Link>
                  </>
                )}
              </Text>
            </Box>
          </Flex>
        );
      })}
    </Flex>
  );
};
