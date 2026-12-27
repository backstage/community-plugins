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

import { Select } from '@backstage/ui';
import { Controller, Control } from 'react-hook-form';
import { FormValues } from '../../types';

type Props = {
  options: string[];
  control: Control<FormValues, object>;
  name: 'status' | 'size';
};

export const InputSelector = ({ name, options, control }: Props) => {
  const label = name.charAt(0).toLocaleUpperCase('en-US') + name.slice(1);

  return (
    <Controller
      name={name}
      control={control}
      rules={{
        required: true,
      }}
      render={({ field }) => (
        <Select
          name={field.name}
          label={label}
          isRequired
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          options={options.map(option => ({ id: option, label: option }))}
        />
      )}
    />
  );
};
