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
import { useContext, useEffect, useMemo, useRef, useState } from 'react';

import { RiInformationLine, RiTriangleFill } from '@remixicon/react';
import { MarkdownContent } from '@backstage/core-components';
import { formatDate } from '../../util/formatDate';
import { MovedState } from '@backstage-community/plugin-tech-radar-common';

import { Box, Button, Flex, Link, Text } from '@backstage/ui';
import { useComponents } from '../hooks/useComponents';
import { RingLegend } from '../Legend/RingLegend';
import { RadarFilterContext } from '../RadarFilterContext';
import { Blip, Quadrant, Ring } from '../../types';
import { RadarBlipDetails } from '../RadarBlipDetails/RadarBlipDetails';
import color from 'color';
import { coreApis, useTranslationRef } from '@backstage/frontend-plugin-api';
import { techRadarTranslationRef } from '../../translations';
import { useApi } from '@backstage/core-plugin-api';
import useObservable from 'react-use/esm/useObservable';

import styles from './RadarAccordion.module.css';
import { cn } from '../../util/cn';

type Props = Readonly<{
  quadrants: Quadrant[];
  rings: Ring[];
}>;

const Moved = (props: {
  moved?: MovedState;
  showLabel?: boolean;
  size: number;
}) => {
  const { t } = useTranslationRef(techRadarTranslationRef);
  const { moved, showLabel = false, size } = props;

  if (moved !== MovedState.Up && moved !== MovedState.Down) {
    return null;
  }

  return (
    <Flex align="center" gap="1.5">
      {showLabel && t('entries.moved')}
      {moved === MovedState.Up ? (
        <RiTriangleFill className={styles.triangleIcon} size={size} />
      ) : (
        <RiTriangleFill
          className={cn(styles.rotate180, styles.triangleIcon)}
          size={size}
        />
      )}
    </Flex>
  );
};

export const RadarAccordion = ({ quadrants, rings }: Props) => {
  const { t } = useTranslationRef(techRadarTranslationRef);
  const {
    blips,
    focusedQuadrant,
    handleSelectedBlip,
    selectedBlip,
    selectedFilters,
  } = useContext(RadarFilterContext);

  const appThemeApi = useApi(coreApis.appTheme);
  const themeId = useObservable(
    appThemeApi.activeThemeId$(),
    appThemeApi.getActiveThemeId(),
  );
  const themeIds = appThemeApi.getInstalledThemes();
  const activeTheme = themeIds.find(theme => theme.id === themeId);
  const isDarkMode = activeTheme?.variant === 'dark';

  const {
    Accordion,
    AccordionPanel,
    AccordionTrigger,
    Dialog,
    DialogBody,
    DialogFooter,
    DialogHeader,
    DialogTrigger,
  } = useComponents();

  const visibleBlips = useMemo(() => {
    return blips
      .filter(blip => blip.visible)
      .filter(blip =>
        focusedQuadrant ? blip.quadrant.id === focusedQuadrant.id : true,
      );
  }, [blips, focusedQuadrant]);

  const [openBlip, setOpenBlip] = useState<Blip>();

  const activeItemRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedBlip && activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [selectedBlip]);

  const onAccordionValueChange = (value?: string) => {
    if (!value) {
      handleSelectedBlip(undefined);
    } else if (value !== selectedBlip?.id) {
      handleSelectedBlip(blips.find(b => b.id === value));
    }
  };

  return (
    <>
      <Box className={styles.container}>
        {rings.map(ring => {
          const ringEntries = visibleBlips.filter(e => e.ring.id === ring.id);

          const ringFilters = selectedFilters.filter(f =>
            f.startsWith('ring:'),
          );
          if (
            ringEntries.length === 0 &&
            ringFilters.length > 0 &&
            !ringFilters.includes(`ring:${ring.id}`)
          ) {
            return null;
          }

          return (
            <div key={ring.id}>
              <Flex align="center" gap="1" className={styles.ringHeader}>
                <Text as="span" className={styles.ringTitle}>
                  {ring.name.toLowerCase()}
                </Text>
                <DialogTrigger>
                  <Button variant="tertiary">
                    <RiInformationLine data-testid="info-icon" />
                  </Button>

                  <Dialog width={1000}>
                    <DialogHeader>{t('ringLegend.title')}</DialogHeader>
                    <DialogBody>
                      <RingLegend
                        highlighted={ring.id}
                        quadrants={quadrants}
                        rings={rings}
                      />
                    </DialogBody>
                    <DialogFooter>
                      <Button variant="secondary" slot="close">
                        {t('ringLegend.close')}
                      </Button>
                    </DialogFooter>
                  </Dialog>
                </DialogTrigger>
              </Flex>

              {ringEntries.length === 0 && (
                <div className={styles.noEntries}>{t('entries.empty')}</div>
              )}

              <Flex direction="column" gap="1" className={styles.blipList}>
                {visibleBlips
                  .filter(blip => blip.ring.id === ring.id)
                  .map(blip => {
                    const timeline = [...blip.timeline].sort(
                      (a, b) => b.date.getTime() - a.date.getTime(),
                    )[0];
                    const timelineDate = formatDate(timeline.date);

                    const isSelected = selectedBlip?.id === blip.id;

                    const ringColor = color(ring.color).hsv();
                    const backgroundColor = isSelected
                      ? color({
                          h: ringColor.hue(),
                          s: isDarkMode ? 80 : 40,
                          v: isDarkMode ? 40 : 100,
                        }).string()
                      : undefined;

                    return (
                      <Accordion
                        className={styles.accordion}
                        isExpanded={isSelected}
                        onExpandedChange={isExpanded =>
                          onAccordionValueChange(
                            isExpanded ? blip.id : undefined,
                          )
                        }
                        style={{ backgroundColor }}
                        key={blip.id}
                        ref={isSelected ? activeItemRef : null}
                      >
                        <AccordionTrigger level={5}>
                          <Flex align="center" gap="2">
                            {blip.title}
                            {!isSelected && (
                              <Moved moved={timeline.moved} size={12} />
                            )}
                          </Flex>
                        </AccordionTrigger>
                        <AccordionPanel>
                          <Flex direction="column" gap="2">
                            <Flex gap="2" className={styles.timelineInfo}>
                              {timelineDate && (
                                <Flex
                                  align="center"
                                  gap={{ initial: '2', sm: '3' }}
                                >
                                  <Moved
                                    moved={timeline.moved}
                                    showLabel
                                    size={12}
                                  />
                                  <Text as="span" className={styles.sinceText}>
                                    {t('entries.since')}{' '}
                                    <Text as="span" weight="bold">
                                      {timelineDate}
                                    </Text>
                                  </Text>
                                </Flex>
                              )}
                            </Flex>
                            {timeline.description ? (
                              <MarkdownContent
                                dialect="gfm"
                                content={timeline.description}
                              />
                            ) : null}
                            <Link
                              className={styles.detailsLink}
                              onClick={() => setOpenBlip(blip)}
                            >
                              {t('entries.details')}
                            </Link>
                          </Flex>
                        </AccordionPanel>
                      </Accordion>
                    );
                  })}
              </Flex>
            </div>
          );
        })}
      </Box>

      <RadarBlipDetails
        blip={openBlip}
        onOpenChange={() => setOpenBlip(undefined)}
      />
    </>
  );
};
