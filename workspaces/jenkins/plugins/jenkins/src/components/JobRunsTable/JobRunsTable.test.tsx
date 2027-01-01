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
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { ResponseError } from '@backstage/errors';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { JenkinsApi, jenkinsApiRef } from '../../api';
import { Job } from '../../api/JenkinsApi';
import { jobRunsRouteRef, rootRouteRef } from '../../plugin';
import { JobRunsTable } from './JobRunsTable';

const entity = {
  apiVersion: 'v1',
  kind: 'Component',
  metadata: { name: 'software' },
};

async function renderJobRuns(getJobBuilds: JenkinsApi['getJobBuilds']) {
  return renderInTestApp(
    <TestApiProvider apis={[[jenkinsApiRef, { getJobBuilds }]]}>
      <EntityProvider entity={entity}>
        <Routes>
          <Route path={jobRunsRouteRef.path} element={<JobRunsTable />} />
        </Routes>
      </EntityProvider>
    </TestApiProvider>,
    {
      mountedRoutes: { '/': rootRouteRef },
      routeEntries: ['/builds/shared-job/runs?instanceName=dev'],
    },
  );
}

describe('<JobRunsTable />', () => {
  it('loads the runs from the instance in the URL', async () => {
    const getJobBuilds = jest.fn().mockResolvedValue({
      displayName: 'shared-job',
      builds: [{ number: 12, url: 'http://jenkins/12', result: 'SUCCESS' }],
    } as Job);

    await renderJobRuns(getJobBuilds);

    expect(await screen.findByText('shared-job Runs')).toBeInTheDocument();
    expect(getJobBuilds).toHaveBeenCalledWith(
      expect.objectContaining({
        jobFullName: 'shared-job',
        instanceName: 'dev',
      }),
    );
  });

  it('shows why the runs could not be loaded instead of an empty table', async () => {
    await renderJobRuns(async () => {
      throw await ResponseError.fromResponse(
        new Response(
          JSON.stringify({
            error: { name: 'NotFoundError', message: 'no such job' },
            response: { statusCode: 404 },
          }),
          { status: 404, headers: { 'content-type': 'application/json' } },
        ),
      );
    });

    expect(
      await screen.findByText("Error: Can't find Jenkins project"),
    ).toBeInTheDocument();
    expect(screen.getByText('no such job')).toBeInTheDocument();
    expect(screen.queryByText(/Runs$/)).not.toBeInTheDocument();
  });
});
