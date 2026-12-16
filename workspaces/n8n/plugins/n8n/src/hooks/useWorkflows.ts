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

import { useApi } from '@backstage/core-plugin-api';
import { useEntity } from '@backstage/plugin-catalog-react';
import useAsyncRetry from 'react-use/esm/useAsyncRetry';
import { n8nApiRef } from '../api';
import { N8N_ANNOTATION } from '../constants';
import type { N8nWorkflow } from '../api/types';

/** A request for one workflow that failed. */
export interface N8nRequestFailure {
  workflowId: string;
  error: Error;
}

/**
 * Splits settled requests, made one per workflow ID, into their values and
 * their failures.
 */
export function partitionSettled<T>(
  workflowIds: string[],
  results: PromiseSettledResult<T>[],
): { values: T[]; failures: N8nRequestFailure[] } {
  const values: T[] = [];
  const failures: N8nRequestFailure[] = [];
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      values.push(result.value);
      return;
    }
    failures.push({
      workflowId: workflowIds[index],
      error:
        result.reason instanceof Error
          ? result.reason
          : new Error(String(result.reason)),
    });
  });
  return { values, failures };
}

/**
 * Loads the workflows linked to the current entity. A workflow that fails to
 * load does not hide the others: it is listed in `failures`, and `error` is
 * set to the first failure.
 *
 * @public
 */
export function useWorkflows(): {
  workflows: N8nWorkflow[];
  failures: N8nRequestFailure[];
  loading: boolean;
  error?: Error;
  retry: () => void;
} {
  const api = useApi(n8nApiRef);
  const { entity } = useEntity();

  const workflowIds =
    entity.metadata.annotations?.[N8N_ANNOTATION]?.split(',').map(id =>
      id.trim(),
    ) ?? [];

  const { value, loading, error, retry } = useAsyncRetry(async () => {
    const results = await Promise.allSettled(
      workflowIds.map(id => api.getWorkflow(id)),
    );
    return partitionSettled(workflowIds, results);
  }, [workflowIds.join(',')]);

  const failures = value?.failures ?? [];

  return {
    workflows: value?.values ?? [],
    failures,
    loading,
    error: (error as Error | undefined) ?? failures[0]?.error,
    retry,
  };
}
