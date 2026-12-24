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
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { TestApiProvider, renderInTestApp } from '@backstage/test-utils';
import type { Entity } from '@backstage/catalog-model';
import { n8nApiRef } from '../../api';
import type { N8nApi } from '../../api/N8nApi';
import type { N8nExecution, N8nWorkflow } from '../../api/types';
import { N8N_ANNOTATION } from '../../constants';
import { N8nOverviewCards } from './N8nOverviewCards';

const entity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'test-component',
    annotations: { [N8N_ANNOTATION]: '1,2' },
  },
  spec: {},
};

function workflow(id: string, active: boolean): N8nWorkflow {
  return {
    id,
    name: `Workflow ${id}`,
    active,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function execution(
  id: string,
  workflowId: string,
  status: N8nExecution['status'],
): N8nExecution {
  return {
    id,
    finished: true,
    mode: 'trigger',
    startedAt: '2026-01-01T00:00:00.000Z',
    stoppedAt: '2026-01-01T00:01:00.000Z',
    workflowId,
    status,
  };
}

const n8nApi = {
  getWorkflow: jest.fn(),
  getExecutions: jest.fn(),
} as unknown as jest.Mocked<N8nApi>;

function renderCards() {
  return renderInTestApp(
    <TestApiProvider apis={[[n8nApiRef, n8nApi]]}>
      <EntityProvider entity={entity}>
        <N8nOverviewCards />
      </EntityProvider>
    </TestApiProvider>,
  );
}

/** The value shown on the card with the given label. */
function statValue(label: string): string | null | undefined {
  return screen.getByText(label).previousElementSibling?.textContent;
}

describe('N8nOverviewCards', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    n8nApi.getWorkflow.mockImplementation(async id => workflow(id, id === '1'));
    n8nApi.getExecutions.mockImplementation(async id => [
      execution(`${id}-a`, id, 'success'),
      execution(`${id}-b`, id, id === '1' ? 'success' : 'error'),
    ]);
  });

  it('shows the statistics when every request succeeds', async () => {
    await renderCards();

    expect(await screen.findByText('Workflows')).toBeInTheDocument();
    expect(statValue('Workflows')).toBe('2');
    expect(statValue('Active')).toBe('1');
    expect(statValue('Success Rate')).toBe('75%');
    expect(statValue('Errors')).toBe('1');
    expect(
      screen.queryByText(/Some n8n data could not be loaded/),
    ).not.toBeInTheDocument();
  });

  it('shows an error instead of counting a workflow that failed to load', async () => {
    n8nApi.getWorkflow.mockImplementation(async id => {
      if (id === '2') throw new Error('Internal Server Error');
      return workflow(id, true);
    });

    await renderCards();

    expect(
      await screen.findByText(/Some n8n data could not be loaded/),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Workflow 2: Internal Server Error'),
    ).toBeInTheDocument();
    expect(statValue('Workflows')).toBe('–');
    expect(statValue('Active')).toBe('–');
    expect(statValue('Success Rate')).toBe('75%');
    expect(statValue('Errors')).toBe('1');
  });

  it('does not show 0 active or 0% when every request fails', async () => {
    n8nApi.getWorkflow.mockRejectedValue(new Error('Bad Gateway'));
    n8nApi.getExecutions.mockRejectedValue(new Error('Bad Gateway'));

    await renderCards();

    expect(
      await screen.findByText(/Some n8n data could not be loaded/),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Executions of workflow 1: Bad Gateway'),
    ).toBeInTheDocument();
    expect(statValue('Workflows')).toBe('–');
    expect(statValue('Active')).toBe('–');
    expect(statValue('Success Rate')).toBe('–');
    expect(statValue('Errors')).toBe('–');
  });
});
