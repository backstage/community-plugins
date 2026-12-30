/*
 * Copyright 2020 The Backstage Authors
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
  useEntity,
  MissingAnnotationEmptyState,
} from '@backstage/plugin-catalog-react';
import { Flex, Focusable, Text, Tooltip, TooltipTrigger } from '@backstage/ui';
import { DateTime } from 'luxon';
import { PropsWithChildren } from 'react';
import useAsync from 'react-use/esm/useAsync';
import { fossaApiRef } from '../../api';
import {
  FOSSA_PROJECT_NAME_ANNOTATION,
  getProjectName,
} from '../getProjectName';

import {
  EmptyState,
  InfoCard,
  InfoCardVariants,
  Progress,
  ResponseErrorPanel,
} from '@backstage/core-components';

import { useApi } from '@backstage/core-plugin-api';
import styles from './FossaCard.module.css';

const Card = ({
  children,
  disabled,
  projectUrl,
  variant = 'gridItem',
}: PropsWithChildren<{
  disabled?: boolean;
  projectUrl?: string;
  variant?: InfoCardVariants;
}>) => {
  return (
    <InfoCard
      title="License Findings"
      deepLink={
        projectUrl
          ? {
              title: 'View more',
              link: projectUrl,
            }
          : undefined
      }
      variant={variant}
      className={disabled ? styles.disabled : undefined}
    >
      {children}
    </InfoCard>
  );
};

export const FossaCard = (props: { variant?: InfoCardVariants }) => {
  const { variant } = props;
  const { entity } = useEntity();
  const fossaApi = useApi(fossaApiRef);

  const projectTitle = getProjectName(entity);
  const { value, loading, error } = useAsync(
    async () =>
      projectTitle ? fossaApi.getFindingSummary(projectTitle) : undefined,
    [fossaApi, projectTitle],
  );

  if (error) {
    return (
      <Card disabled variant={variant}>
        <ResponseErrorPanel error={error} />
      </Card>
    );
  }

  if (loading) {
    return (
      <Card disabled variant={variant}>
        <Progress />
      </Card>
    );
  }

  if (!projectTitle) {
    return (
      <Card disabled variant={variant}>
        <MissingAnnotationEmptyState
          annotation={FOSSA_PROJECT_NAME_ANNOTATION}
        />
      </Card>
    );
  }

  if (!value) {
    return (
      <Card disabled variant={variant}>
        <EmptyState
          missing="info"
          title="No information to display"
          description={`There is no Fossa project with title '${projectTitle}'.`}
        />
      </Card>
    );
  }

  return (
    <Card projectUrl={value.projectUrl} variant={variant}>
      <Flex
        direction="column"
        justify="between"
        align="center"
        gap="2"
        className={styles.content}
      >
        <Flex direction="column" align="center" gap="2">
          <Text
            as="p"
            className={
              value.issueCount > 0 || value.dependencyCount === 0
                ? styles.numberError
                : styles.numberSuccess
            }
          >
            {value.issueCount}
          </Text>
          {value.dependencyCount > 0 && (
            <Text as="p" color="secondary" className={styles.description}>
              Number of issues
            </Text>
          )}
          {value.dependencyCount === 0 && (
            <Text as="p" color="secondary" className={styles.description}>
              No Dependencies.
              <br />
              Please check your FOSSA project settings.
            </Text>
          )}
        </Flex>

        <Flex direction="column" align="center" gap="1">
          <Text as="p" variant="body-small" color="secondary">
            Last analyzed on{' '}
            {DateTime.fromISO(value.timestamp).toLocaleString(
              DateTime.DATETIME_MED,
            )}
          </Text>
          <Text as="p" variant="body-small" color="secondary">
            Based on {value.dependencyCount} Dependencies on branch{' '}
            <TooltipTrigger>
              <Focusable>
                <Text
                  variant="body-small"
                  color="secondary"
                  className={styles.branch}
                  role="button"
                  tabIndex={0}
                >
                  {value.projectDefaultBranch}
                </Text>
              </Focusable>
              <Tooltip>
                The default branch can be changed by a FOSSA admin.
              </Tooltip>
            </TooltipTrigger>
            .
          </Text>
        </Flex>
      </Flex>
    </Card>
  );
};
