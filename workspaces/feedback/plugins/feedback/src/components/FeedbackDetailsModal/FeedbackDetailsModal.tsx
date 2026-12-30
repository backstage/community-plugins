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

import { useEffect, useState } from 'react';
import useAsync from 'react-use/lib/useAsync';
import { parseEntityRef } from '@backstage/catalog-model';
import { useQueryParamState } from '@backstage/core-components';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Link,
  Text,
} from '@backstage/ui';
import {
  RiArrowDownSLine,
  RiArrowRightUpLine,
  RiArrowUpSLine,
  RiBugLine,
  RiFeedbackLine,
} from '@remixicon/react';

import { feedbackApiRef } from '../../api';
import styles from './FeedbackDetailsModal.module.css';

export const FeedbackDetailsModal = () => {
  const api = useApi(feedbackApiRef);
  const toastApi = useApi(coreApis.toast);
  const [feedbackId, setFeedbackId] = useQueryParamState<string | undefined>(
    'id',
  );
  const [expandDescription, setExpandDescription] = useState(false);

  const feedback = useAsync(
    () =>
      feedbackId ? api.getFeedbackById(feedbackId) : Promise.resolve(undefined),
    [api, feedbackId],
  );
  const data = feedback.loading ? undefined : feedback.value?.data;
  const ticket = useAsync(
    () =>
      data?.ticketUrl
        ? api.getTicketDetails(data.feedbackId)
        : Promise.resolve(undefined),
    [api, data],
  );
  const errorMessage = feedback.value?.error ?? feedback.error?.message;

  useEffect(() => {
    if (errorMessage) {
      toastApi.post({
        title: 'Could not load feedback',
        description: errorMessage,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [toastApi, errorMessage]);

  function handleClose() {
    setExpandDescription(false);
    setFeedbackId(undefined);
  }

  const description = data?.description ?? '';
  const truncated = description.length > 400 && !expandDescription;
  const cutoff = description.lastIndexOf(' ', 400);
  const ticketDetails = !ticket.loading ? ticket.value : undefined;

  const feedbackStatus = errorMessage ? (
    <Alert
      status="danger"
      icon
      title="Could not load feedback"
      description={errorMessage}
    />
  ) : (
    <Alert status="info" loading title="Loading feedback" />
  );

  return (
    <Dialog
      width={640}
      isOpen={Boolean(feedbackId)}
      onOpenChange={open => {
        if (!open) handleClose();
      }}
    >
      <DialogHeader>
        <span className={styles.dialogTitle}>
          {data &&
            (data.feedbackType === 'FEEDBACK' ? (
              <RiFeedbackLine aria-label="Feedback" role="img" />
            ) : (
              <RiBugLine aria-label="Bug" role="img" />
            ))}
          {data?.summary ?? 'Feedback details'}
        </span>
      </DialogHeader>
      <DialogBody>
        {data ? (
          <Flex direction="column" gap="4">
            <Flex direction="column" gap="2">
              <Text as="p" color="secondary">
                Submitted by{' '}
                <EntityRefLink entityRef={data.createdBy}>
                  {parseEntityRef(data.createdBy).name}
                </EntityRefLink>{' '}
                on {new Date(data.createdAt).toLocaleString()}
              </Text>
              <Text as="p" className={styles.description}>
                {truncated
                  ? `${description.slice(0, cutoff > 0 ? cutoff : 400)}…`
                  : description || 'No description provided'}
              </Text>
              {description.length > 400 && (
                <Button
                  variant="tertiary"
                  iconStart={
                    expandDescription ? (
                      <RiArrowUpSLine />
                    ) : (
                      <RiArrowDownSLine />
                    )
                  }
                  aria-expanded={expandDescription}
                  onPress={() => setExpandDescription(!expandDescription)}
                >
                  {expandDescription ? 'Read Less' : 'Read More'}
                </Button>
              )}
            </Flex>
            <dl className={styles.metadata}>
              <div>
                <dt>
                  {data.feedbackType === 'FEEDBACK'
                    ? 'Feedback submitted for'
                    : 'Issue raised for'}
                </dt>
                <dd>
                  <EntityRefLink entityRef={data.projectId}>
                    {parseEntityRef(data.projectId).name}
                  </EntityRefLink>
                </dd>
              </div>
              <div>
                <dt>Tag</dt>
                <dd>
                  <Badge>{data.tag}</Badge>
                </dd>
              </div>
              {data.ticketUrl && (
                <div>
                  <dt>Ticket Id</dt>
                  <dd>
                    <Link
                      target="_blank"
                      rel="noopener noreferrer"
                      href={data.ticketUrl}
                    >
                      {data.ticketUrl.split('/').pop()}
                    </Link>
                  </dd>
                </div>
              )}
              {ticketDetails && (
                <>
                  <div>
                    <dt>Status</dt>
                    <dd>
                      <Badge>{ticketDetails.status}</Badge>
                    </dd>
                  </div>
                  <div>
                    <dt>Assignee</dt>
                    <dd>
                      <Flex align="center" gap="2">
                        {ticketDetails.avatarUrl && (
                          <Avatar
                            src={ticketDetails.avatarUrl}
                            name={
                              ticketDetails.assignee ?? 'Jira ticket assignee'
                            }
                            size="x-small"
                            purpose="decoration"
                          />
                        )}
                        <Text>{ticketDetails.assignee ?? 'Unassigned'}</Text>
                      </Flex>
                    </dd>
                  </div>
                </>
              )}
            </dl>
            {data.ticketUrl && ticket.loading && (
              <Alert status="info" loading title="Loading ticket details" />
            )}
            {ticket.error && (
              <Alert
                status="danger"
                icon
                title="Could not load ticket details"
                description={ticket.error.message}
              />
            )}
          </Flex>
        ) : (
          feedbackStatus
        )}
      </DialogBody>
      {data?.ticketUrl && (
        <DialogFooter>
          <ButtonLink
            target="_blank"
            rel="noopener noreferrer"
            href={data.ticketUrl}
            iconEnd={<RiArrowRightUpLine />}
          >
            View Ticket
          </ButtonLink>
        </DialogFooter>
      )}
    </Dialog>
  );
};
