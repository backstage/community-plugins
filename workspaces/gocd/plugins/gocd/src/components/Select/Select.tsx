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
import { JSX } from 'react';
import { Select } from '@backstage/ui';

export type Item = {
  label: string;
  value: string | number;
};

type SelectComponentProps = {
  value: string;
  items: Item[];
  label: string;
  onChange: (value: string) => void;
};

export const SelectComponent = ({
  value,
  items,
  label,
  onChange,
}: SelectComponentProps): JSX.Element => {
  return (
    <Select
      label={label}
      value={value}
      onChange={key => {
        if (key !== null && !Array.isArray(key)) {
          onChange(String(key));
        }
      }}
      options={items.map(item => ({
        value: String(item.value),
        label: item.label,
      }))}
      isDisabled={items.length === 0}
    />
  );
};
