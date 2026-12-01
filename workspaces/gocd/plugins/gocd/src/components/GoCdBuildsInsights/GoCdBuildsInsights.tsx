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
import { JSX } from 'react';
import { groupBy, mean } from 'lodash';
import {
  PipelineHistory,
  Job,
  toBuildResultStatus,
  GoCdBuildResultStatus,
} from '../../api/gocdApi.model';
import { Focusable } from 'react-aria-components';
import {
  Box,
  Card,
  CardBody,
  Grid,
  Text,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import { DateTime, Duration } from 'luxon';

export type GoCdBuildsInsightsProps = {
  pipelineHistory: PipelineHistory | undefined;
  loading: boolean;
  error: Error | undefined;
};

function runFrequency(pipelineHistory: PipelineHistory): string {
  const lastMonth = DateTime.now().minus({ month: 1 });
  const buildLastMonth = pipelineHistory.pipelines
    .map(p => p.scheduled_date)
    .filter((d): d is number => !!d)
    .map(d => DateTime.fromMillis(d))
    .filter(d => d > lastMonth).length;
  return `${buildLastMonth} last month`;
}

function meanTimeBetweenFailures(jobs: Job[]): string {
  const timeBetweenFailures: Duration[] = [];
  for (let index = 1; index < jobs.length; index++) {
    const job = jobs[index];
    if (!job.result) {
      continue;
    }
    if (toBuildResultStatus(job.result) === GoCdBuildResultStatus.error) {
      let previousFailedJob: Job | null = null;
      for (let j = index - 1; j >= 0; j--) {
        const candidateJob = jobs[j];
        if (!candidateJob.result) {
          continue;
        }
        if (
          toBuildResultStatus(candidateJob.result) ===
          GoCdBuildResultStatus.error
        ) {
          previousFailedJob = candidateJob;
          break;
        }
      }
      if (
        !previousFailedJob ||
        !job.scheduled_date ||
        !previousFailedJob.scheduled_date
      ) {
        continue;
      }
      const failedJobDate = DateTime.fromMillis(job.scheduled_date);
      const previousFailedJobDate = DateTime.fromMillis(
        previousFailedJob.scheduled_date,
      );
      const timeBetweenFailure = failedJobDate.diff(previousFailedJobDate);
      timeBetweenFailures.push(timeBetweenFailure);
    }
  }
  return formatMean(timeBetweenFailures);
}

/**
 * Imagine a sequence like:
 * S - S - S - F - S - F - F - S - S
 *
 * We iterate until finding a failure, and then iterate forward
 * until we find the first immediate success to then
 * calculate the time difference between the scheduling of the jobs.
 */
function meanTimeToRecovery(jobs: Job[]): string {
  const timeToRecoverIntervals: Duration[] = [];
  for (let index = 0; index < jobs.length; index++) {
    const job = jobs[index];
    if (!job.result) {
      continue;
    }
    if (toBuildResultStatus(job.result) === GoCdBuildResultStatus.error) {
      let nextSuccessfulJob: Job | null = null;
      for (let j = index + 1; j < jobs.length; j++) {
        const candidateJob = jobs[j];
        if (!candidateJob.result) {
          continue;
        }
        if (
          toBuildResultStatus(candidateJob.result) ===
          GoCdBuildResultStatus.successful
        ) {
          nextSuccessfulJob = candidateJob;
          break;
        }
      }
      if (
        !nextSuccessfulJob ||
        !job.scheduled_date ||
        !nextSuccessfulJob.scheduled_date
      ) {
        continue;
      }
      const failedJobDate = DateTime.fromMillis(job.scheduled_date);
      const successfulJobDate = DateTime.fromMillis(
        nextSuccessfulJob.scheduled_date,
      );
      const timeToRecovery = successfulJobDate.diff(failedJobDate);
      timeToRecoverIntervals.push(timeToRecovery);
    }
  }

  return formatMean(timeToRecoverIntervals);
}

function formatMean(durations: Duration[]): string {
  if (durations.length === 0) {
    return 'N/A';
  }

  const mttr: Duration = Duration.fromMillis(
    mean(durations.map(i => i.milliseconds)),
  );
  return mttr.toFormat("d'd' h'h' m'm' s's'");
}

function failureRate(jobs: Job[]): {
  title: string;
  subtitle: string;
} {
  const resultGroups = new Map(
    Object.entries(groupBy(jobs, 'result')).map(([key, value]) => [
      toBuildResultStatus(key),
      value.flat(),
    ]),
  );
  const failedJobs = resultGroups.get(GoCdBuildResultStatus.error);
  if (!failedJobs) {
    return {
      title: '0',
      subtitle: '(no failed jobs found)',
    };
  }

  resultGroups.delete(GoCdBuildResultStatus.error);
  const nonFailedJobs = Array.from(resultGroups.values()).flat();

  const totalJobs = failedJobs.length + nonFailedJobs.length;
  const percentage = (failedJobs.length / totalJobs) * 100;
  const decimalPercentage = (Math.round(percentage * 100) / 100).toFixed(2);
  return {
    title: `${decimalPercentage}%`,
    subtitle: `(${failedJobs.length} out of ${totalJobs} jobs)`,
  };
}

export const GoCdBuildsInsights = (
  props: GoCdBuildsInsightsProps,
): JSX.Element => {
  const { pipelineHistory, loading, error } = props;

  if (loading || error || !pipelineHistory) {
    return <></>;
  }

  // We reverse the array to calculate insights to make sure jobs are ordered
  // by their schedule date.
  const stages = pipelineHistory.pipelines
    .slice()
    .reverse()
    .map(p => p.stages)
    .flat();
  const jobs = stages.map(s => s.jobs).flat();

  const failureRateObj: { title: string; subtitle: string } = failureRate(jobs);

  const cards = [
    {
      tooltip: 'What is your deployment frequency?',
      title: 'Run Frequency',
      value: runFrequency(pipelineHistory),
    },
    {
      tooltip: 'How long does it take to fix a failure?',
      title: 'Mean Time to Recovery',
      value: meanTimeToRecovery(jobs),
    },
    {
      tooltip: 'How often do changes fail?',
      title: 'Mean Time Between Failures',
      value: meanTimeBetweenFailures(jobs),
    },
    {
      tooltip: 'What percentage of changes result in a failure?',
      title: 'Failure Rate',
      value: failureRateObj.title,
      subtitle: failureRateObj.subtitle,
    },
  ];

  return (
    <Box data-testid="GoCdBuildsInsightsBox" mb="2">
      <Grid.Root columns={{ initial: '2', sm: '4' }} gap="2">
        {cards.map(card => (
          <Grid.Item key={card.title}>
            <TooltipTrigger>
              <Focusable>
                <div
                  role="img"
                  aria-label={[card.title, card.value, card.subtitle]
                    .filter(Boolean)
                    .join(', ')}
                >
                  <Card>
                    <CardBody>
                      <Text as="p" variant="body-medium">
                        {card.title}
                      </Text>
                      <Text as="p" variant="title-medium">
                        {card.value}
                      </Text>
                      {card.subtitle && (
                        <Text as="p" variant="body-medium">
                          {card.subtitle}
                        </Text>
                      )}
                    </CardBody>
                  </Card>
                </div>
              </Focusable>
              <Tooltip>{card.tooltip}</Tooltip>
            </TooltipTrigger>
          </Grid.Item>
        ))}
      </Grid.Root>
    </Box>
  );
};
