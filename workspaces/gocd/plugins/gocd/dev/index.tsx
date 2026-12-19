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
import { createDevApp } from '@backstage/dev-utils';
import { Entity } from '@backstage/catalog-model';
import { ConfigReader } from '@backstage/core-app-api';
import { coreApis } from '@backstage/frontend-plugin-api';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { TestApiProvider } from '@backstage/test-utils';
import { GoCdApi } from '../src/api/gocdApi';
import { Pipeline, PipelineHistory } from '../src/api/gocdApi.model';
import { EntityGoCdContent, gocdPlugin } from '../src';
import { gocdApiRef } from '../src/plugin';

const mockEntity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'example-service',
    annotations: {
      'gocd.org/pipelines': 'build-pipeline, deploy-pipeline',
      'backstage.io/source-location':
        'url:https://github.com/acme/example-service/tree/main/',
    },
  },
  spec: { type: 'service', lifecycle: 'production', owner: 'team-a' },
};

const hoursAgo = (hours: number) => Date.now() - hours * 60 * 60 * 1000;

const buildPipeline = (
  name: string,
  counter: number,
  hours: number,
  statuses: string[],
  comment: string,
): Pipeline => ({
  name,
  counter,
  label: `${counter}`,
  comment: null,
  scheduled_date: hoursAgo(hours),
  build_cause: {
    trigger_message: 'modified by dev',
    trigger_forced: false,
    approver: '',
    material_revisions: [
      {
        changed: true,
        material: {
          name: 'repo',
          fingerprint: 'abc',
          type: 'Git',
          description: 'URL: https://github.com/acme/example-service',
        },
        modifications: [
          {
            revision: `a1b2c3d${counter}`,
            modified_time: hoursAgo(hours),
            user_name: 'Jane Developer',
            comment,
            email_address: null,
          },
        ],
      },
    ],
  },
  stages: statuses.map((status, i) => ({
    name: ['build', 'test', 'deploy'][i],
    status,
    counter: '1',
    scheduled: true,
    result: status,
    jobs: [
      {
        name: 'job',
        state: 'Completed',
        result: status,
        scheduled_date: hoursAgo(hours),
      },
    ],
  })),
});

const histories: Record<string, PipelineHistory> = {
  'build-pipeline': {
    _links: { next: { href: '' } },
    pipelines: [
      buildPipeline(
        'build-pipeline',
        6,
        1,
        ['Passed', 'Passed', 'Building'],
        'Add retry to health check',
      ),
      buildPipeline(
        'build-pipeline',
        5,
        5,
        ['Passed', 'Failed', 'Cancelled'],
        'Refactor config loading',
      ),
      buildPipeline(
        'build-pipeline',
        4,
        30,
        ['Passed', 'Passed', 'Passed'],
        'Bump dependencies',
      ),
      buildPipeline(
        'build-pipeline',
        3,
        80,
        ['Failed', 'Cancelled', 'Cancelled'],
        'Introduce caching layer',
      ),
      buildPipeline(
        'build-pipeline',
        2,
        120,
        ['Passed', 'Passed', 'Passed'],
        'Fix typo in README',
      ),
    ],
  },
  'deploy-pipeline': {
    _links: { next: { href: '' } },
    pipelines: [
      buildPipeline(
        'deploy-pipeline',
        2,
        3,
        ['Passed', 'Passed', 'Passed'],
        'Release 1.4.0',
      ),
      buildPipeline(
        'deploy-pipeline',
        1,
        48,
        ['Passed', 'Failed', 'Cancelled'],
        'Release 1.3.0',
      ),
    ],
  },
};

const mockGoCdApi: GoCdApi = {
  async getPipelineHistory(pipelineName) {
    return histories[pipelineName] ?? { message: 'Pipeline not found' };
  },
};

createDevApp()
  .registerPlugin(gocdPlugin)
  .addPage({
    title: 'GoCD',
    path: '/gocd',
    element: (
      <TestApiProvider
        apis={[
          [gocdApiRef, mockGoCdApi],
          [
            coreApis.config,
            new ConfigReader({ gocd: { baseUrl: 'https://gocd.example.com' } }),
          ],
        ]}
      >
        <EntityProvider entity={mockEntity}>
          <EntityGoCdContent />
        </EntityProvider>
      </TestApiProvider>
    ),
  })
  .render();
