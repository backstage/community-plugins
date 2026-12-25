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

import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { LatestRunCard } from './Cards';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { JenkinsApi, jenkinsApiRef } from '../../api';
import { JenkinsClient, Project } from '../../api/JenkinsApi';

describe('<LatestRunCard />', () => {
  const entity = {
    apiVersion: 'v1',
    kind: 'Component',
    metadata: {
      name: 'software',
      description: 'This is the description',
      annotations: { JENKINS_ANNOTATION: 'jenkins' },
    },
  };

  const jenkinsApi: Partial<JenkinsApi> = {
    getProjects: () =>
      Promise.resolve([
        { lastBuild: { timestamp: 0, status: 'success', url: 'foo' } },
      ] as Project[]),
  };

  it('should show success status of latest build', async () => {
    const { getByText } = await renderInTestApp(
      <TestApiProvider apis={[[jenkinsApiRef, jenkinsApi]]}>
        <EntityProvider entity={entity}>
          <LatestRunCard branch="master" />
        </EntityProvider>
      </TestApiProvider>,
    );

    expect(getByText('Completed')).toBeInTheDocument();
  });

  it('should show the appropriate error in case of a connection error', async () => {
    const jenkinsApiWithError: Partial<JenkinsApi> = {
      getProjects: () => Promise.reject(new Error('Unauthorized')),
    };

    const { getByText } = await renderInTestApp(
      <TestApiProvider apis={[[jenkinsApiRef, jenkinsApiWithError]]}>
        <EntityProvider entity={entity}>
          <LatestRunCard branch="master" />
        </EntityProvider>
      </TestApiProvider>,
    );

    expect(getByText("Error: Can't connect to Jenkins")).toBeInTheDocument();
    expect(getByText('Unauthorized')).toBeInTheDocument();
  });

  it('should show the appropriate error in case Jenkins project is not found', async () => {
    const jenkinsApiWithError: Partial<JenkinsApi> = {
      getProjects: () =>
        Promise.reject({
          notFound: true,
          message: 'jenkins-project not found',
        }),
    };

    const { getByText } = await renderInTestApp(
      <TestApiProvider apis={[[jenkinsApiRef, jenkinsApiWithError]]}>
        <EntityProvider entity={entity}>
          <LatestRunCard branch="master" />
        </EntityProvider>
      </TestApiProvider>,
    );

    expect(getByText("Error: Can't find Jenkins project")).toBeInTheDocument();
    expect(getByText('jenkins-project not found')).toBeInTheDocument();
  });

  it('should tell a missing project from an outage when using the default client', async () => {
    const renderWithStatus = async (status: number, message: string) => {
      const client = new JenkinsClient({
        discoveryApi: { getBaseUrl: async () => 'http://localhost/jenkins' },
        fetchApi: {
          fetch: async () =>
            new Response(
              JSON.stringify({
                error: { name: 'Error', message },
                response: { statusCode: status },
              }),
              { status, headers: { 'content-type': 'application/json' } },
            ),
        },
      });
      return renderInTestApp(
        <TestApiProvider apis={[[jenkinsApiRef, client]]}>
          <EntityProvider entity={entity}>
            <LatestRunCard branch="master" />
          </EntityProvider>
        </TestApiProvider>,
      );
    };

    const missing = await renderWithStatus(404, 'no such job');
    expect(
      await missing.findByText("Error: Can't find Jenkins project"),
    ).toBeInTheDocument();
    expect(missing.getByText('no such job')).toBeInTheDocument();
    missing.unmount();

    const outage = await renderWithStatus(500, 'connect ECONNREFUSED');
    expect(
      await outage.findByText("Error: Can't connect to Jenkins"),
    ).toBeInTheDocument();
    expect(outage.getByText('connect ECONNREFUSED')).toBeInTheDocument();
  });

  describe('when title is undefined', () => {
    it('should render default text', async () => {
      const { getByText } = await renderInTestApp(
        <TestApiProvider apis={[[jenkinsApiRef, jenkinsApi]]}>
          <EntityProvider entity={entity}>
            <LatestRunCard branch="main" />
          </EntityProvider>
        </TestApiProvider>,
      );

      expect(getByText('Latest main build')).toBeVisible();
    });
  });

  describe('when title is defined as string', () => {
    it('should render the title as is', async () => {
      const { getByText } = await renderInTestApp(
        <TestApiProvider apis={[[jenkinsApiRef, jenkinsApi]]}>
          <EntityProvider entity={entity}>
            <LatestRunCard branch="main" title="My custom tile!" />
          </EntityProvider>
        </TestApiProvider>,
      );

      expect(getByText('My custom tile!')).toBeVisible();
    });
  });

  describe('when title is defined as function', () => {
    it('should call the function and use its return', async () => {
      const titleFn = (branch: string) => `Show ${branch} status`;

      const { getByText } = await renderInTestApp(
        <TestApiProvider apis={[[jenkinsApiRef, jenkinsApi]]}>
          <EntityProvider entity={entity}>
            <LatestRunCard branch="main" title={titleFn} />
          </EntityProvider>
        </TestApiProvider>,
      );

      expect(getByText('Show main status')).toBeVisible();
    });
  });
});
