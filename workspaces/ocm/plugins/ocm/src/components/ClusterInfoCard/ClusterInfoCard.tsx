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
import useAsyncFn from 'react-use/lib/useAsyncFn';
import useDebounce from 'react-use/lib/useDebounce';

import { ErrorPanel, Progress, WarningPanel } from '@backstage/core-components';
import { ErrorResponseBody } from '@backstage/errors';
import { useApi } from '@backstage/frontend-plugin-api';
import { EntityInfoCard, useEntity } from '@backstage/plugin-catalog-react';
import { RequirePermission } from '@backstage/plugin-permission-react';

import {
  ANNOTATION_PROVIDER_ID,
  Cluster,
  ocmEntityReadPermission,
} from '@backstage-community/plugin-ocm-common';

import { OcmApiRef } from '../../api';
import { DataGrid } from '../DataGrid';
import { Status } from '../Status';
import { Update } from '../Update';

export const ClusterInfoCardContent = () => {
  const { entity } = useEntity();
  const ocmApi = useApi(OcmApiRef);
  const providerId = entity.metadata.annotations?.[ANNOTATION_PROVIDER_ID];

  const [{ value: cluster, loading, error: asyncError }, refresh] = useAsyncFn(
    async () => {
      if (!providerId) {
        return null;
      }
      return ocmApi.getClusterByName(providerId, entity.metadata.name);
    },
    [ocmApi, providerId, entity.metadata.name],
    { loading: true },
  );
  useDebounce(refresh, 10);

  const isError = Boolean(asyncError || (cluster && 'error' in cluster));
  const error = isError
    ? asyncError ||
      Object.assign(new Error((cluster as ErrorResponseBody)?.error?.message), {
        ...(cluster as ErrorResponseBody)?.error,
      })
    : null;
  const data = isError || loading ? null : (cluster as Cluster | null);

  if (loading) {
    return <Progress />;
  }
  if (error) {
    return <ErrorPanel error={error} />;
  }
  if (!data) {
    return <WarningPanel severity="error" title="No cluster data available" />;
  }

  data.openshiftVersion = (
    <Update
      data={{ version: data.openshiftVersion!, update: data.update! }}
      align="end"
    />
  ) as any;
  data.status = (<Status status={data.status} />) as any;
  const nameMap = new Map<string, string>([
    ['name', 'Name'],
    ['status', 'Status'],
    ['kubernetesVersion', 'Kubernetes version'],
    ['openshiftId', 'OpenShift ID'],
    ['openshiftVersion', 'OpenShift version'],
    ['platform', 'Platform'],
  ]);
  return (
    <RequirePermission permission={ocmEntityReadPermission}>
      <DataGrid data={data} nameMap={nameMap} />
    </RequirePermission>
  );
};

/**
 * @public
 */
export const ClusterInfoCard = () => {
  return (
    <EntityInfoCard title="Cluster Info">
      <ClusterInfoCardContent />
    </EntityInfoCard>
  );
};
