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
import { useContext, useMemo } from 'react';

import { FieldLabel, Flex, IdentifiedOption, Key, Select } from '@backstage/ui';

import { ComputedStatus } from '@backstage-community/plugin-tekton-react';

import { TektonResourcesContext } from '../../hooks/TektonResourcesContext';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { tektonTranslationRef } from '../../translations/index.ts';

export const StatusSelector = () => {
  const { t } = useTranslationRef(tektonTranslationRef);

  const { selectedStatus, setSelectedStatus } = useContext(
    TektonResourcesContext,
  );

  const onStatusChange = (status: Key | Key[] | null) => {
    if (typeof status === 'string') {
      setSelectedStatus(status as ComputedStatus);
    }
  };
  const options = useMemo(
    () =>
      Object.entries(ComputedStatus)
        .sort(([keyA], [keyB]) => {
          if (keyA === keyB) {
            return 0;
          } else if (keyA < keyB) {
            return -1;
          }
          return 1;
        })
        .map<IdentifiedOption>(([key, _value]) => ({
          id: key,
          label: t(`pipelineRunStatus.${key as ComputedStatus}`),
        })),
    [t],
  );

  return (
    <Flex align="center" gap="2">
      <FieldLabel
        label={t('statusSelector.label')}
        htmlFor="tekton-status-selector"
        style={
          {
            '--bui-font-size-2': '1rem',
            '--bui-font-weight-regular': 'bold',
            marginBottom: 0,
          } as any
        }
      />
      <Select
        id="tekton-status-selector"
        options={options}
        value={selectedStatus}
        onChange={onStatusChange}
      />
    </Flex>
  );
};
