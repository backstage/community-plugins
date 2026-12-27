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

import { ReactNode, useEffect, useMemo, useRef } from 'react';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { Combobox } from '@backstage/ui';
import { Controller, Control } from 'react-hook-form';
import { FormValues } from '../../types';
import { useApi } from '@backstage/core-plugin-api';
import useAsync from 'react-use/esm/useAsync';
import { entityPresentationApiRef } from '@backstage/plugin-catalog-react';

type Props = {
  users: Entity[];
  defaultValue: string | null;
  label: string;
  name: 'responsible';
  control: Control<FormValues, object>;
  rules?: Record<string, any>;
};

type UserOption = { id: string; label: string; leadingIcon?: ReactNode };

type UserComboboxProps = {
  label: string;
  options: UserOption[];
  loading: boolean;
  isRequired: boolean;
  errorMessage?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
};

/**
 * The value is either the entity ref of one of the options, or free text.
 */
const UserCombobox = ({
  label,
  options,
  loading,
  isRequired,
  errorMessage,
  value,
  onChange,
  onBlur,
}: UserComboboxProps) => {
  const selected = options.find(option => option.id === value);

  // Selecting an option reports both its key and its label within the same
  // event, so the latest value has to be available before the next render.
  const latestValue = useRef(value);
  useEffect(() => {
    latestValue.current = value;
  }, [value]);

  const update = (newValue: string) => {
    latestValue.current = newValue;
    onChange(newValue);
  };

  return (
    <Combobox
      label={label}
      options={options}
      loading={{ state: loading ? 'loading' : 'idle' }}
      allowsCustomValue
      isRequired={isRequired}
      validationBehavior="aria"
      validate={() => errorMessage ?? null}
      value={selected?.id ?? null}
      onChange={key => {
        if (key !== null) update(String(key));
      }}
      search={{
        inputValue: selected?.label ?? value,
        onInputChange: text => {
          const current = options.find(({ id }) => id === latestValue.current);
          if (current?.label === text) return;
          update(options.find(option => option.label === text)?.id ?? text);
        },
      }}
      onBlur={onBlur}
    />
  );
};

export const UserSelector = ({
  users,
  defaultValue,
  label,
  name,
  control,
  rules,
}: Props) => {
  const entityPresentationApi = useApi(entityPresentationApiRef);

  const { value: presentedOptions, loading } = useAsync(
    async () =>
      Promise.all(
        users.map(async user => {
          const { primaryTitle, Icon } = await entityPresentationApi.forEntity(
            user,
          ).promise;
          return {
            id: stringifyEntityRef(user),
            label: primaryTitle,
            leadingIcon: Icon ? <Icon fontSize="inherit" /> : undefined,
          };
        }),
      ),
    [users],
  );

  const options = useMemo(
    (): UserOption[] =>
      presentedOptions ??
      users.map(user => ({
        id: stringifyEntityRef(user),
        label: user.metadata.name,
      })),
    [presentedOptions, users],
  );

  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      defaultValue={defaultValue ?? ''}
      render={({
        field: { onChange, onBlur, value },
        fieldState: { error },
      }) => (
        <UserCombobox
          label={label}
          options={options}
          loading={loading}
          isRequired={!!rules?.required}
          errorMessage={error?.message}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
        />
      )}
    />
  );
};
