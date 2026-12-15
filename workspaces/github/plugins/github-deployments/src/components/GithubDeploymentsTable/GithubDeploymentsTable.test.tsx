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
import { render, screen } from '@testing-library/react';
import { GithubDeployment } from '../../api';
import { GithubDeploymentsTable } from './GithubDeploymentsTable';

jest.mock('@backstage/ui', () => {
  const actual = jest.requireActual('@backstage/ui');

  return {
    ...actual,
    Table: ({ data }: { data: Array<{ id: string }> }) => (
      <div>
        {data.map(({ id }) => (
          <div id={id}>{id}</div>
        ))}
      </div>
    ),
  };
});

const createDeployment = (id?: string): GithubDeployment => ({
  environment: 'production',
  state: 'ACTIVE',
  updatedAt: '2026-12-02T00:00:00Z',
  id,
  commit: null,
  statuses: { nodes: [] },
  creator: { login: 'release-bot' },
  repository: { nameWithOwner: 'org/repo' },
  payload: '{}',
});

describe('GithubDeploymentsTable', () => {
  it('uses the deployment ID to create a unique table row ID', async () => {
    render(
      <GithubDeploymentsTable
        deployments={[
          createDeployment('deployment-1'),
          createDeployment('deployment-2'),
        ]}
        isLoading={false}
        reload={jest.fn()}
      />,
    );

    expect(
      await screen.findByText('production-deployment-1-release-bot'),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('production-deployment-2-release-bot'),
    ).toBeInTheDocument();
  });

  it('uses the update time when the deployment ID is unavailable', async () => {
    render(
      <GithubDeploymentsTable
        deployments={[createDeployment()]}
        isLoading={false}
        reload={jest.fn()}
      />,
    );

    expect(
      await screen.findByText('production-2026-12-02T00:00:00Z-release-bot'),
    ).toBeInTheDocument();
  });
});
