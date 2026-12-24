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

import { PropsWithChildren } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { TestApiProvider } from '@backstage/test-utils';
import type { Entity } from '@backstage/catalog-model';
import { n8nApiRef } from '../api';
import type { N8nApi } from '../api/N8nApi';
import { N8N_ANNOTATION } from '../constants';
import { partitionSettled, useWorkflows } from './useWorkflows';

const entity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'test-component',
    annotations: { [N8N_ANNOTATION]: '1, 2' },
  },
  spec: {},
};

const workflow = {
  id: '1',
  name: 'Deploy to Production',
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('partitionSettled', () => {
  it('splits values and failures and keeps the workflow ID of each failure', () => {
    const result = partitionSettled(
      ['1', '2', '3'],
      [
        { status: 'fulfilled', value: 'a' },
        { status: 'rejected', reason: new Error('boom') },
        { status: 'rejected', reason: 'not an error' },
      ],
    );

    expect(result.values).toEqual(['a']);
    expect(result.failures).toEqual([
      { workflowId: '2', error: new Error('boom') },
      { workflowId: '3', error: new Error('not an error') },
    ]);
  });
});

describe('useWorkflows', () => {
  const n8nApi = {
    getWorkflow: jest.fn(),
  } as unknown as jest.Mocked<N8nApi>;

  const wrapper = ({ children }: PropsWithChildren) => (
    <TestApiProvider apis={[[n8nApiRef, n8nApi]]}>
      <EntityProvider entity={entity}>{children}</EntityProvider>
    </TestApiProvider>
  );

  beforeEach(() => jest.resetAllMocks());

  it('keeps the workflows that loaded when another one fails', async () => {
    n8nApi.getWorkflow.mockImplementation(async id => {
      if (id === '2') throw new Error('Internal Server Error');
      return workflow;
    });

    const { result } = renderHook(() => useWorkflows(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.workflows).toEqual([workflow]);
    expect(result.current.failures).toEqual([
      { workflowId: '2', error: new Error('Internal Server Error') },
    ]);
    expect(result.current.error).toEqual(new Error('Internal Server Error'));
  });

  it('reports no error when every workflow loads', async () => {
    n8nApi.getWorkflow.mockResolvedValue(workflow);

    const { result } = renderHook(() => useWorkflows(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.workflows).toHaveLength(2);
    expect(result.current.failures).toEqual([]);
    expect(result.current.error).toBeUndefined();
  });
});
