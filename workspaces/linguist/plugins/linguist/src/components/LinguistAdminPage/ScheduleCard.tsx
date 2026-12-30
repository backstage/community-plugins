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

import { Alert, Card, CardBody, CardHeader, Flex, Text } from '@backstage/ui';
import {
  LinguistAdminConfig,
  LinguistAdminTask,
} from '@backstage-community/plugin-linguist-common';
import { Detail, DetailList } from './DetailList';
import { formatDateTime, formatDuration, formatRelative } from './format';
import { PillTone, StatusPill } from './StatusPill';
import styles from './LinguistAdminPage.module.css';

const taskPill = (task: LinguistAdminTask): [PillTone, string] => {
  if (!task.scheduled) return ['neutral', 'Not scheduled'];
  if (task.status === 'running') return ['info', 'Running'];
  if (task.status === 'idle') {
    return task.lastRunError
      ? ['danger', 'Last run failed']
      : ['success', 'Idle'];
  }
  return ['warning', 'Status unavailable'];
};

const when = (iso: string | null, fallback: string): Detail['value'] =>
  formatRelative(iso) ?? fallback;

export const ScheduleCard = ({
  config,
  task,
}: {
  config: LinguistAdminConfig;
  task: LinguistAdminTask;
}) => {
  const [tone, label] = taskPill(task);
  const frequency = formatDuration(config.schedule?.frequency);
  const runs: Detail[] =
    task.status === 'running'
      ? [
          {
            label: 'Current run started',
            value: when(task.lastRunStartedAt, 'Just now'),
            hint: formatDateTime(task.lastRunStartedAt),
          },
        ]
      : [
          {
            label: 'Next run',
            value: when(task.nextRunAt, 'Not planned yet'),
            hint: task.nextRunAt ? formatDateTime(task.nextRunAt) : undefined,
          },
        ];
  runs.push({
    label: 'Last run finished',
    value: when(task.lastRunEndedAt, 'Has not run yet'),
    hint: task.lastRunEndedAt ? formatDateTime(task.lastRunEndedAt) : undefined,
  });

  return (
    <Card className={styles.card}>
      <CardHeader>
        <Flex justify="between" align="start" gap="3">
          <div>
            <Text as="h2" variant="title-x-small" weight="bold">
              Schedule
            </Text>
            <Text as="p" variant="body-small" color="secondary">
              {frequency
                ? `Processes a batch every ${frequency}`
                : 'Background processing task'}
            </Text>
          </div>
          <StatusPill tone={tone}>{label}</StatusPill>
        </Flex>
      </CardHeader>
      <CardBody>
        {!task.scheduled ? (
          <Text as="p" variant="body-small" color="secondary">
            No schedule is configured, so Linguist does not process entities in
            the background.
          </Text>
        ) : (
          <Flex direction="column" gap="4">
            {task.lastRunError && (
              <Alert status="danger" title={task.lastRunError} />
            )}
            {task.status === null && (
              <Text as="p" variant="body-small" color="secondary">
                The scheduler did not report this task's state. Run times will
                appear once it does.
              </Text>
            )}
            <DetailList
              items={[
                ...(task.status === null ? [] : runs),
                {
                  label: 'Frequency',
                  value: frequency ? `Every ${frequency}` : 'Not set',
                },
                {
                  label: 'Timeout',
                  value: formatDuration(config.schedule?.timeout) ?? 'Not set',
                },
                {
                  label: 'Initial delay',
                  value:
                    formatDuration(config.schedule?.initialDelay) ?? 'None',
                },
                {
                  label: 'Scope',
                  value:
                    config.schedule?.scope === 'local'
                      ? 'Local, runs on every instance'
                      : 'Global, runs on one instance at a time',
                },
              ]}
            />
          </Flex>
        )}
      </CardBody>
    </Card>
  );
};
