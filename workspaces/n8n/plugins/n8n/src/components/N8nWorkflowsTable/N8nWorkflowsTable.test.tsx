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

import { screen } from '@testing-library/react';
import { configApiRef } from '@backstage/core-plugin-api';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  MockConfigApi,
  TestApiProvider,
  renderInTestApp,
} from '@backstage/test-utils';
import type { Entity } from '@backstage/catalog-model';
import { n8nApiRef } from '../../api';
import type { N8nApi } from '../../api/N8nApi';
import { N8N_ANNOTATION } from '../../constants';
import { N8nWorkflowsTable } from './N8nWorkflowsTable';

const entity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'test-component',
    annotations: { [N8N_ANNOTATION]: '1' },
  },
  spec: {},
};

const n8nApi: jest.Mocked<N8nApi> = {
  getWorkflows: jest.fn(),
  getWorkflow: jest.fn(),
  getExecutions: jest.fn(),
  activateWorkflow: jest.fn(),
  deactivateWorkflow: jest.fn(),
};

function renderTable(config: object = {}) {
  return renderInTestApp(
    <TestApiProvider
      apis={[
        [n8nApiRef, n8nApi],
        [configApiRef, new MockConfigApi(config)],
      ]}
    >
      <EntityProvider entity={entity}>
        <N8nWorkflowsTable />
      </EntityProvider>
    </TestApiProvider>,
  );
}

describe('N8nWorkflowsTable', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    n8nApi.getWorkflow.mockResolvedValue({
      id: '1',
      name: 'Deploy to Production',
      active: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('shows the activate and deactivate controls by default', async () => {
    await renderTable();

    expect(await screen.findByText('Deploy to Production')).toBeInTheDocument();
    expect(screen.getByText('Actions')).toBeInTheDocument();
    expect(screen.getByTitle('Deactivate workflow')).toBeInTheDocument();
  });

  it('hides the activate and deactivate controls in read-only mode', async () => {
    await renderTable({ n8n: { readOnly: true } });

    expect(await screen.findByText('Deploy to Production')).toBeInTheDocument();
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Deactivate workflow')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Activate workflow')).not.toBeInTheDocument();
  });
});
