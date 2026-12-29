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
import { MovedState } from '@backstage-community/plugin-tech-radar-common';
import { Button, Flex, Link } from '@backstage/ui';
import { MarkdownContent } from '@backstage/core-components';
import { useComponents } from './../hooks/useComponents';
import { RiRecordCircleLine, RiTriangleFill } from '@remixicon/react';
import { formatDate } from '../../util/formatDate';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { techRadarTranslationRef } from '../../translations';

import type { Blip } from '../../types';
import styles from './RadarBlipDetails.module.css';

type Props = Readonly<{
  blip?: Blip;
  onOpenChange?: (open: boolean) => void;
}>;

export const RadarBlipDetails = (props: Props) => {
  const { t } = useTranslationRef(techRadarTranslationRef);
  const { Dialog, DialogBody, DialogFooter, DialogHeader } = useComponents();

  const { blip, onOpenChange } = props;

  const snapshots = [...(blip?.timeline ?? [])].sort(
    (t1, t2) => t1.date.getTime() - t2.date.getTime(),
  );

  const movedInDirection = (movedState?: MovedState) => {
    const icon = (() => {
      switch (movedState) {
        case MovedState.Down:
          return (
            <RiTriangleFill
              className={`${styles.rotate180} ${styles.triangleIcon}`}
              size={12}
            />
          );
        case MovedState.Up:
          return <RiTriangleFill className={styles.triangleIcon} size={12} />;
        default:
          return <RiRecordCircleLine size={16} />;
      }
    })();

    return <Flex align="center">{icon}</Flex>;
  };

  return (
    <Dialog onOpenChange={onOpenChange} isOpen={!!blip} width={900}>
      <DialogHeader>{blip?.title}</DialogHeader>
      <DialogBody className={styles.dialogContent}>
        {blip?.description ? (
          <MarkdownContent dialect="gfm" content={blip.description} />
        ) : null}
        <table>
          <thead>
            <tr className={styles.tableRow}>
              <th className={styles.tableHeader}>
                {t('entryDetails.movedInDirection')}
              </th>
              <th className={styles.tableHeader}>
                {t('entryDetails.movedToRing')}
              </th>
              <th className={styles.tableHeader}>
                {t('entryDetails.movedOnDate')}
              </th>
              <th className={styles.tableHeader}>
                {t('entryDetails.description')}
              </th>
            </tr>
          </thead>
          <tbody>
            {snapshots.map((snapshot, idx) => {
              return (
                <tr className={styles.tableRow} key={idx}>
                  <td>{movedInDirection(snapshot.moved)}</td>
                  <td className={styles.capitalize}>{snapshot.ring.name}</td>
                  <td className={styles.dateCell}>
                    {formatDate(snapshot.date)}
                  </td>
                  <td>
                    {snapshot.description ? (
                      <MarkdownContent
                        dialect="gfm"
                        content={snapshot.description}
                      />
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DialogBody>
      <DialogFooter>
        {blip?.links?.map(link => (
          <Link
            className={styles.learnMoreLink}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            key={link.url}
          >
            {link.title}
          </Link>
        ))}

        {blip?.url ? (
          <Link
            className={styles.learnMoreLink}
            href={blip.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('entryDetails.learnMore')}
          </Link>
        ) : null}

        <Button variant="secondary" slot="close">
          {t('entryDetails.close')}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
