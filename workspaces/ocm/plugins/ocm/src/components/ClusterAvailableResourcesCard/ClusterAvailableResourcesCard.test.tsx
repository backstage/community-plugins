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
import { renderInTestApp } from '@backstage/test-utils';

import { ANNOTATION_PROVIDER_ID } from '@backstage-community/plugin-ocm-common';

import abortedCluster from '../../../__fixtures__/aborted-cluster.json';
import clusterOne from '../../../__fixtures__/cluster1.json';
import { ClusterAvailableResourcesCard } from './ClusterAvailableResourcesCard';

const mockEntity = {
  apiVersion: 'backstage.io/v1beta1',
  kind: 'Resource',
  spec: { owner: 'unknown', type: 'kubernetes-cluster' },
  metadata: {
    name: 'foo',
    namespace: 'default',
    annotations: {
      [ANNOTATION_PROVIDER_ID]: 'hub',
    },
  },
};

const getClusterByName = jest.fn();

jest.mock('@backstage/plugin-catalog-react', () => ({
  ...jest.requireActual('@backstage/plugin-catalog-react'),
  useEntity: jest.fn(() => ({ entity: mockEntity })),
  EntityInfoCard: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div>
      <h3>{title}</h3>
      {children}
    </div>
  ),
}));

jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  useApi: () => ({
    getClusterByName,
  }),
}));

jest.mock('@backstage/plugin-permission-react', () => ({
  RequirePermission: jest
    .fn()
    .mockImplementation(({ permission, children }) => (
      <div>
        {`${permission}`}
        {children}
      </div>
    )),
}));

describe('ClusterAvailableResourceCard', () => {
  beforeEach(() => {
    getClusterByName.mockReset();
  });

  afterAll(() => {
    jest.resetAllMocks();
  });

  it('should render the table', async () => {
    getClusterByName.mockResolvedValue(clusterOne);
    const { findByText } = await renderInTestApp(
      <ClusterAvailableResourcesCard />,
    );

    expect(await findByText('96')).toBeInTheDocument();
    expect(await findByText('503 Gi')).toBeInTheDocument();
    expect(await findByText('750')).toBeInTheDocument();
  });

  it('should render nothing when there is no cluster data', async () => {
    getClusterByName.mockResolvedValue(null);
    const { findByText, queryByText } = await renderInTestApp(
      <ClusterAvailableResourcesCard />,
    );

    expect(await findByText(/No cluster data available/)).toBeInTheDocument();
    expect(queryByText('96')).toBeNull();
    expect(queryByText('503 Gi')).toBeNull();
    expect(queryByText('750')).toBeNull();
  });

  it('should render nothing when available resources are missing', async () => {
    getClusterByName.mockResolvedValue(abortedCluster);
    const { findByText, queryByText } = await renderInTestApp(
      <ClusterAvailableResourcesCard />,
    );

    expect(await findByText(/No cluster data available/)).toBeInTheDocument();
    expect(queryByText('96')).toBeNull();
    expect(queryByText('503 Gi')).toBeNull();
    expect(queryByText('750')).toBeNull();
  });
});
