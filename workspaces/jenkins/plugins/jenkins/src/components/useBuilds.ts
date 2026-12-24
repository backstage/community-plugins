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
import { useState } from 'react';
import useAsyncRetry from 'react-use/esm/useAsyncRetry';
import { jenkinsApiRef, JenkinsInstanceError } from '../api';
import { useApi } from '@backstage/core-plugin-api';
import { coreApis } from '@backstage/frontend-plugin-api';
import { useEntity } from '@backstage/plugin-catalog-react';
import { getCompoundEntityRef } from '@backstage/catalog-model';
import { ResponseError } from '@backstage/errors';

export enum ErrorType {
  CONNECTION_ERROR,
  NOT_FOUND,
}

/**
 * Hook to expose the latest build for all the pipelines/projects for an entity.
 * If `branch` is provided, the latest build for only that branch will be given (but still as a list)
 *
 * TODO: deprecate branch and add a generic filter concept.
 */
export function useBuilds({ branch }: { branch?: string } = {}) {
  const { entity } = useEntity();
  const entityName = getCompoundEntityRef(entity);
  const api = useApi(jenkinsApiRef);
  const errorApi = useApi(coreApis.error);

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(5);
  const [error, setError] = useState<{
    message: string;
    errorType: ErrorType;
  }>();
  const [instanceErrors, setInstanceErrors] = useState<JenkinsInstanceError[]>(
    [],
  );

  const restartBuild = async (
    jobFullName: string,
    buildNumber: string,
    instanceName?: string,
  ) => {
    try {
      await api.retry({
        entity: entityName,
        jobFullName,
        buildNumber,
        instanceName,
      });
    } catch (e) {
      errorApi.post(e);
    }
  };

  const {
    loading,
    value: projects,
    retry,
  } = useAsyncRetry(async () => {
    setError(undefined);
    try {
      const options = {
        entity: getCompoundEntityRef(entity),
        filter: { branch },
      };
      // Custom JenkinsApi implementations may not have getProjectsWithErrors.
      const result = api.getProjectsWithErrors
        ? await api.getProjectsWithErrors(options)
        : { projects: await api.getProjects(options), errors: [] };

      setTotal(result.projects.length);
      setInstanceErrors(result.errors);

      return result.projects;
    } catch (e) {
      const errorType = e.notFound
        ? ErrorType.NOT_FOUND
        : ErrorType.CONNECTION_ERROR;
      // A ResponseError's own message is only the status line; the reason
      // given by the backend is in its cause.
      const message = e instanceof ResponseError ? e.cause.message : e.message;
      setInstanceErrors([]);
      setError({ message, errorType });
      throw e;
    }
  }, [api, errorApi, entity, branch]);

  return [
    {
      page,
      pageSize,
      loading,
      projects,
      total,
      error,
      instanceErrors,
    },
    {
      setPage,
      setPageSize,
      restartBuild,
      retry, // fetch data again
    },
  ] as const;
}
