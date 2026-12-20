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

import { Combobox, Flex, Text, TextField } from '@backstage/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ProxmoxApi } from '../api/ProxmoxApi';
import { useReadOnRequest } from '../hooks/useReadOnRequest';
import { proxmoxInventoryReadPermission } from '@backstage-community/plugin-proxmox-common';
import {
  isValue,
  narrowingOf,
  optionsOf,
  PickerKind,
  PickerSources,
  PickerUiOptions,
  sourceOf,
  valueOf,
} from './options';

/** What a picker takes of what the scaffolder gives a form field. */
export type ProxmoxPickerProps = {
  formData?: unknown;
  onChange: (value?: any) => void;
  schema: { type?: unknown; title?: string; description?: string };
  uiSchema?: {
    'ui:options'?: PickerUiOptions;
    'ui:title'?: string;
    'ui:description'?: string;
  };
  name?: string;
  required?: boolean;
  disabled?: boolean;
  rawErrors?: string[];
  /** The values of the whole form, for the fields a picker follows. */
  formContext?: { formData?: Record<string, unknown> };
};

const INVENTORY_READ = [proxmoxInventoryReadPermission.name];

// The same functions on every render, as reading on request needs them.
const READS: Record<
  keyof PickerSources,
  (api: ProxmoxApi) => Promise<PickerSources>
> = {
  inventory: async api => ({ inventory: await api.getInventory() }),
  pools: async api => ({ pools: await api.getPools() }),
  osTemplates: async api => ({ osTemplates: await api.getOsTemplates() }),
};

const NOTHING: Record<PickerKind, string> = {
  connection: 'No Proxmox connection is configured',
  node: 'There is no node to choose from',
  vm: 'There is no virtual machine to choose from',
  container: 'There is no container to choose from',
  template: 'There is no template to choose from',
  storage: 'There is no storage to choose from',
  pool: 'There is no resource pool to choose from',
  osTemplate: 'There is no container template to choose from',
};

/**
 * A form field that offers what Proxmox has instead of asking for its name:
 * connections, nodes, guests, storages, pools or container templates, read
 * with the credentials of the user and limited to what the template, or
 * another field of the form, says.
 */
export function ProxmoxPicker(
  props: ProxmoxPickerProps & { kind: PickerKind },
) {
  const { kind, formData, schema, uiSchema, required, disabled } = props;
  const label = uiSchema?.['ui:title'] ?? schema.title ?? props.name;
  const description = uiSchema?.['ui:description'] ?? schema.description;
  const errors = props.rawErrors?.length
    ? props.rawErrors.join(' ')
    : undefined;

  const {
    value: sources,
    error,
    loading,
  } = useReadOnRequest(READS[sourceOf(kind)], INVENTORY_READ);

  // By value, so that typing in another field does not make new options.
  const narrowed = JSON.stringify(
    narrowingOf(uiSchema?.['ui:options'], props.formContext?.formData),
  );
  const { options, unavailable } = useMemo(
    () =>
      sources
        ? optionsOf(kind, sources, JSON.parse(narrowed))
        : { options: [], unavailable: [] },
    [kind, sources, narrowed],
  );

  // Two storages of two nodes can have one name: what was clicked is kept.
  const [pickedId, setPickedId] = useState<string>();
  const selected =
    options.find(
      option => option.id === pickedId && isValue(kind, formData, option),
    ) ?? options.find(option => isValue(kind, formData, option));

  const onChange = useRef(props.onChange);
  onChange.current = props.onChange;
  const filled = formData !== undefined && formData !== null && formData !== '';
  const stale = Boolean(sources) && filled && !selected;
  useEffect(() => {
    // What is no longer offered must not be submitted.
    if (stale) {
      onChange.current(undefined);
    }
  }, [stale]);

  if (!sources && error) {
    const why = `The list could not be read from Proxmox: ${error.message}`;
    if (schema.type === 'object') {
      return (
        <Flex direction="column" gap="1">
          <Text weight="bold">{label}</Text>
          <Text color="danger">{why}</Text>
        </Flex>
      );
    }
    const numeric = schema.type === 'number' || schema.type === 'integer';
    return (
      <Flex direction="column" gap="1">
        <TextField
          label={label}
          description={description}
          isRequired={required}
          isDisabled={disabled}
          isInvalid={Boolean(errors)}
          value={filled ? String(formData) : ''}
          onChange={text => {
            const typed = text.trim();
            if (!typed) {
              props.onChange(undefined);
            } else if (!numeric) {
              props.onChange(typed);
            } else if (/^\d+$/.test(typed)) {
              props.onChange(Number(typed));
            }
          }}
        />
        <Text variant="body-small" color="secondary">
          {why} Enter the value instead.
        </Text>
        {errors && <Text color="danger">{errors}</Text>}
      </Flex>
    );
  }

  let placeholder: string | undefined;
  if (!sources) {
    placeholder = 'Reading from Proxmox…';
  } else if (options.length === 0) {
    placeholder = NOTHING[kind];
  }

  return (
    <Flex direction="column" gap="1">
      <Combobox
        label={label}
        description={description}
        placeholder={placeholder}
        isRequired={required}
        isDisabled={disabled || (!sources && loading)}
        isInvalid={Boolean(errors)}
        options={options.map(option => ({
          id: option.id,
          label: option.label,
          description: option.description,
        }))}
        search={{
          filter: (item, query) =>
            `${item.label} ${item.description ?? ''}`
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        }}
        selectedKey={selected?.id ?? null}
        onSelectionChange={key => {
          const option = options.find(candidate => candidate.id === key);
          setPickedId(option?.id);
          props.onChange(
            option ? valueOf(kind, schema.type, option.pick) : undefined,
          );
        }}
      />
      {unavailable.map(message => (
        <Text key={message} variant="body-small" color="secondary">
          Not listed, because it could not be read: {message}
        </Text>
      ))}
      {errors && <Text color="danger">{errors}</Text>}
    </Flex>
  );
}
