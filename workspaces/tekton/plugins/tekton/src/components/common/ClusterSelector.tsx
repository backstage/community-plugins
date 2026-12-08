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
import { useContext, useState, useMemo } from 'react';

import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { FieldLabel, Flex, IdentifiedOption, Key, Select } from '@backstage/ui';

import { TektonResourcesContext } from '../../hooks/TektonResourcesContext';
import { tektonTranslationRef } from '../../translations';

export const ClusterSelector = () => {
  const { t } = useTranslationRef(tektonTranslationRef);

  const {
    clusters: k8sClusters,
    selectedCluster,
    setSelectedCluster: setClusterContext,
  } = useContext(TektonResourcesContext);

  const clusterOptions = useMemo(
    () =>
      k8sClusters.map<IdentifiedOption>(cluster => ({
        id: cluster,
        label: cluster,
      })),
    [k8sClusters],
  );

  const curCluster =
    selectedCluster && k8sClusters?.length > 0
      ? k8sClusters[selectedCluster]
      : k8sClusters?.[0];

  const [clusterSelected, setClusterSelected] = useState<Key | null>(
    curCluster,
  );

  const onChange = (value: Key | Key[] | null) => {
    if (typeof value === 'string') {
      const index = k8sClusters.findIndex(cluster => cluster === value);
      setClusterContext(index);
      setClusterSelected(value);
    } else if (!value) {
      setClusterContext(-1);
      setClusterSelected(null);
    }
  };
  return (
    <Flex align="center" gap="2">
      <FieldLabel
        label={t('clusterSelector.label')}
        htmlFor="tekton-cluster-selector"
        style={
          {
            '--bui-font-size-2': '1rem',
            '--bui-font-weight-regular': 'bold',
            marginBottom: 0,
          } as any
        }
      />
      <Select
        id="tekton-cluster-selector"
        options={clusterOptions}
        value={clusterSelected}
        onChange={onChange}
      />
    </Flex>
  );
};
