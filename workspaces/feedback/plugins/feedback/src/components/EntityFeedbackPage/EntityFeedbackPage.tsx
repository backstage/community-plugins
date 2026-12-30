/*
 * Copyright 2024 The Backstage Authors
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

import { stringifyEntityRef } from '@backstage/catalog-model';
import { useEntity } from '@backstage/plugin-catalog-react';
import {
  Button,
  ButtonIcon,
  ButtonLink,
  Flex,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import { RiAddLine, RiArrowRightUpLine, RiRefreshLine } from '@remixicon/react';

import { coreApis, useAnalytics, useApi } from '@backstage/frontend-plugin-api';
import { CreateFeedbackModal } from '../CreateFeedbackModal/CreateFeedbackModal';
import { FeedbackDetailsModal } from '../FeedbackDetailsModal';
import { FeedbackTable } from '../FeedbackTable';
import { CustomEmptyState } from './CustomEmptyState';

export const EntityFeedbackPage = () => {
  const config = useApi(coreApis.config);
  const toastApi = useApi(coreApis.toast);

  const { entity } = useEntity();
  const analytics = useAnalytics();

  const [modalOpen, setModalOpen] = useState(false);

  const [tableLoading, setTableLoading] = useState(false);
  const [tableVersion, setTableVersion] = useState(0);

  const projectEntity = stringifyEntityRef(entity);

  const annotations = entity.metadata.annotations;
  const pluginConfig = {
    feedbackType: annotations?.['feedback/type'],
    feedbackHost:
      annotations?.['feedback/host'] ??
      config
        .getOptionalConfigArray('feedback.integrations.jira')?.[0]
        ?.getOptionalString('host'),
    feedbackEmailTo: annotations?.['feedback/email-to'],
    jiraProjectKey: annotations?.['jira/project-key'],
  };

  async function handleModalOpen() {
    analytics.captureEvent('click', 'open - create feedback modal');

    return setModalOpen(true);
  }

  const handleModalClose = (
    respObj?: { message?: string; error?: string } | false,
  ) => {
    setModalOpen(false);
    analytics.captureEvent('click', 'close - feedback modal');
    if (respObj) {
      setTableVersion(version => version + 1);
      if (respObj.error) {
        toastApi.post({
          description: respObj.error,
          title: 'An error occured',
          status: 'danger',
          timeout: 5000,
        });
      } else if (respObj.message) {
        toastApi.post({
          title: respObj.message,
          status: 'success',
          timeout: 5000,
        });
      }
    }
  };

  const handleResyncClick = () => {
    analytics.captureEvent('click', 'refresh');
    setTableVersion(version => version + 1);
  };

  return pluginConfig.feedbackType === undefined ? (
    <CustomEmptyState {...pluginConfig} />
  ) : (
    <Flex direction="column" gap="4">
      <FeedbackDetailsModal />
      <Flex justify="end" align="center" gap="2" style={{ flexWrap: 'wrap' }}>
        <Button iconStart={<RiAddLine />} onPress={handleModalOpen}>
          Submit Feedback
        </Button>
        {pluginConfig.feedbackType === 'JIRA' && (
          <ButtonLink
            variant="secondary"
            iconEnd={<RiArrowRightUpLine />}
            href={`${pluginConfig.feedbackHost}/projects/${pluginConfig.jiraProjectKey}/summary`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Go to Jira Project
          </ButtonLink>
        )}
        <TooltipTrigger>
          <ButtonIcon
            variant="secondary"
            aria-label="Refresh"
            icon={<RiRefreshLine />}
            onPress={handleResyncClick}
            isPending={tableLoading}
          />
          <Tooltip>Refresh feedback</Tooltip>
        </TooltipTrigger>
      </Flex>
      <CreateFeedbackModal
        projectEntity={projectEntity}
        open={modalOpen}
        configType={pluginConfig.feedbackType}
        handleModalCloseFn={handleModalClose}
      />
      <FeedbackTable
        key={tableVersion}
        projectId={projectEntity}
        onLoadingChange={setTableLoading}
      />
    </Flex>
  );
};
