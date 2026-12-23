/*
 * Copyright 2021 The Backstage Authors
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

import { useState } from 'react';
import {
  Box,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  Flex,
  Text,
} from '@backstage/ui';
import { StatusTag } from '../StatusTag/StatusTag';
import { BazaarProject } from '../../types';
import { DateTime } from 'luxon';
import { HomePageBazaarInfoCard } from '../HomePageBazaarInfoCard';
import { Entity } from '@backstage/catalog-model';
import styles from './ProjectCard.module.css';

type Props = {
  project: BazaarProject;
  fetchBazaarProjects: () => Promise<BazaarProject[]>;
  catalogEntities: Entity[];
  height: 'large' | 'small';
};

export const ProjectCard = ({
  project,
  fetchBazaarProjects,
  catalogEntities,
  height,
}: Props) => {
  const [openCard, setOpenCard] = useState(false);
  const { title, status, updatedAt, description, membersCount } = project;

  const handleClose = () => {
    setOpenCard(false);
    fetchBazaarProjects();
  };

  return (
    <>
      <Dialog
        width={640}
        isOpen={openCard}
        onOpenChange={isOpen => {
          if (!isOpen) handleClose();
        }}
      >
        <HomePageBazaarInfoCard
          initProject={project}
          handleClose={handleClose}
          initEntity={catalogEntities[0] || null}
        />
      </Dialog>

      <Card
        className={styles.card}
        label={title}
        onPress={() => setOpenCard(true)}
      >
        <CardHeader>
          <Flex direction="column" gap="1">
            <Text as="h3" variant="title-small" truncate>
              {title}
            </Text>
            <Text variant="body-small" color="secondary">
              {`updated ${DateTime.fromISO(
                new Date(updatedAt!).toISOString(),
              ).toRelative({
                base: DateTime.now(),
              })}`}
            </Text>
          </Flex>
        </CardHeader>
        <CardBody>
          <Flex
            justify="between"
            align="center"
            gap="1"
            className={styles.meta}
          >
            <StatusTag status={status} />
            <Text>
              {Number(membersCount) === 1
                ? `${membersCount} member`
                : `${membersCount} members`}
            </Text>
          </Flex>
          <Box mt="3" className={`${styles.description} ${styles[height]}`}>
            <Text as="p">{description}</Text>
          </Box>
        </CardBody>
      </Card>
    </>
  );
};
