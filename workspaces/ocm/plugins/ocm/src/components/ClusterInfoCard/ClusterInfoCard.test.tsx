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

import data from '../../../__fixtures__/cluster1.json';
import { ClusterInfoCard } from './ClusterInfoCard';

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

jest.mock('../Status', () => ({
  Status: () => 'Ready',
}));

jest.mock('../Update', () => ({
  Update: () => '4.10.26',
}));

describe('ClusterInfoCard', () => {
  beforeEach(() => {
    getClusterByName.mockReset();
  });

  afterAll(() => {
    jest.resetAllMocks();
  });

  it('should render the table', async () => {
    getClusterByName.mockResolvedValue(data);
    const { findByText } = await renderInTestApp(<ClusterInfoCard />);

    expect(await findByText('foo')).toBeInTheDocument();
    expect(await findByText('Ready')).toBeInTheDocument();
    expect(await findByText('v1.23.5+012e945')).toBeInTheDocument();
    expect(
      await findByText('91976abd-8b8e-47b9-82d3-e84793396ed7'),
    ).toBeInTheDocument();
    expect(await findByText('4.10.26')).toBeInTheDocument();
    expect(await findByText('BareMetal')).toBeInTheDocument();
  });

  it('should render nothing when there is no cluster data', async () => {
    getClusterByName.mockResolvedValue(null);
    const { findByText, queryByText } = await renderInTestApp(
      <ClusterInfoCard />,
    );

    expect(await findByText(/No cluster data available/)).toBeInTheDocument();
    expect(queryByText('foo')).toBeNull();
    expect(queryByText('Ready')).toBeNull();
    expect(queryByText('v1.23.5+012e945')).toBeNull();
    expect(queryByText('91976abd-8b8e-47b9-82d3-e84793396ed7')).toBeNull();
    expect(queryByText('4.10.26')).toBeNull();
    expect(queryByText('BareMetal')).toBeNull();
  });
});
