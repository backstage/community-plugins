/*
 * Copyright 2021 The Backstage Authors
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

import { useMemo, useState } from 'react';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { Combobox } from '@backstage/ui';

type Props = {
  catalogEntities: Entity[];
  onChange: (entity: Entity | null) => void;
  disableClearable: boolean;
  defaultValue: Entity | null;
  label?: string;
  'aria-label'?: string;
};

export const ProjectSelector = ({
  catalogEntities,
  onChange,
  disableClearable,
  defaultValue,
  label,
  'aria-label': ariaLabel,
}: Props) => {
  const [selectedRef, setSelectedRef] = useState(
    defaultValue ? stringifyEntityRef(defaultValue) : null,
  );

  const options = useMemo(
    () =>
      catalogEntities.map(entity => ({
        id: stringifyEntityRef(entity),
        label: entity.metadata.name,
      })),
    [catalogEntities],
  );

  return (
    <Combobox
      label={label}
      aria-label={ariaLabel}
      options={options}
      value={selectedRef}
      onChange={key => {
        if (key === null && disableClearable) return;
        const ref = key === null ? null : String(key);
        setSelectedRef(ref);
        onChange(
          catalogEntities.find(entity => stringifyEntityRef(entity) === ref) ??
            null,
        );
      }}
    />
  );
};
