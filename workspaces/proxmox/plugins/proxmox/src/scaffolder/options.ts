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

import {
  ProxmoxInventory,
  ProxmoxOsTemplateList,
  ProxmoxPoolList,
} from '@backstage-community/plugin-proxmox-common';
import { formatBytes } from '../format';

/** What a picker offers. */
export type PickerKind =
  | 'connection'
  | 'node'
  | 'vm'
  | 'container'
  | 'template'
  | 'storage'
  | 'pool'
  | 'osTemplate';

/**
 * What was picked, with where it is: the value of a field of the type
 * `object`. `connection` is the title of the connection.
 */
export type ProxmoxPick = {
  connection: string;
  node?: string;
  vmid?: number;
  name?: string;
  storage?: string;
  pool?: string;
  volid?: string;
};

export type PickerOption = {
  id: string;
  label: string;
  description?: string;
  pick: ProxmoxPick;
};

/** What a template, or another field of the form, limits the options to. */
export type PickerNarrowing = {
  connection?: string;
  node?: string;
  pool?: string;
  storage?: string;
  tags?: string[];
  content?: string[];
  /** Of the templates, those of virtual machines or of containers only. */
  guestType?: 'vm' | 'container';
};

/** The `ui:options` of the pickers; each picker takes the ones that fit. */
export type PickerUiOptions = {
  connection?: string;
  connectionField?: string;
  node?: string;
  nodeField?: string;
  pool?: string;
  poolField?: string;
  storage?: string;
  storageField?: string;
  tags?: string[];
  content?: string[];
  guestType?: 'vm' | 'container';
};

/** The lists the options are made from; a picker reads the one it needs. */
export type PickerSources = {
  inventory?: ProxmoxInventory;
  pools?: ProxmoxPoolList;
  osTemplates?: ProxmoxOsTemplateList;
};

/** Which list a picker reads. */
export function sourceOf(kind: PickerKind): keyof PickerSources {
  if (kind === 'pool') {
    return 'pools';
  }
  return kind === 'osTemplate' ? 'osTemplates' : 'inventory';
}

type Located = { connectionTitle: string; instance: string };

/** A connection is named by its title, its host and port, or its URL. */
export function isConnection(wanted: string | undefined, where: Located) {
  const name = wanted?.trim().toLowerCase();
  if (!name) {
    return true;
  }
  const instance = where.instance.toLowerCase();
  if (name === where.connectionTitle.toLowerCase() || name === instance) {
    return true;
  }
  try {
    return new URL(name).host === instance;
  } catch {
    return false;
  }
}

const described = (...parts: Array<string | undefined | false>) =>
  parts.filter(Boolean).join(' · ') || undefined;

const sameText = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

const distinct = (...lists: Array<Located[] | undefined>) =>
  new Set(lists.flatMap(list => list ?? []).map(({ instance }) => instance))
    .size;

const named = (where: Located, message: string, storage?: string) =>
  `${where.connectionTitle}${
    storage ? `, storage ${storage}` : ''
  }: ${message}`;

function poolOptions(list: ProxmoxPoolList, narrowing: PickerNarrowing) {
  const here = (where: Located) => isConnection(narrowing.connection, where);
  const several = distinct(list.pools, list.unavailable) > 1;
  return {
    options: list.pools.filter(here).map(entry => ({
      id: `${entry.instance}/${entry.pool}`,
      label: entry.pool,
      description: described(entry.comment, several && entry.connectionTitle),
      pick: { connection: entry.connectionTitle, pool: entry.pool },
    })),
    unavailable: list.unavailable
      .filter(here)
      .map(entry => named(entry, entry.error.message)),
  };
}

function osTemplateOptions(
  list: ProxmoxOsTemplateList,
  { connection, node, storage }: PickerNarrowing,
) {
  const here = (where: Located) => isConnection(connection, where);
  const several = distinct(list.templates, list.unavailable) > 1;
  return {
    options: list.templates
      .filter(here)
      .filter(
        entry =>
          (!node || entry.nodes.includes(node)) &&
          (!storage || entry.storage === storage),
      )
      .map(entry => ({
        id: `${entry.instance}/${entry.nodes.join(',')}/${entry.volid}`,
        label: entry.name,
        description: described(
          entry.storage,
          entry.size !== undefined && formatBytes(entry.size),
          several && entry.connectionTitle,
        ),
        pick: {
          connection: entry.connectionTitle,
          storage: entry.storage,
          volid: entry.volid,
        },
      })),
    unavailable: list.unavailable
      .filter(here)
      .filter(entry => !storage || !entry.storage || entry.storage === storage)
      .map(entry => named(entry, entry.error.message, entry.storage)),
  };
}

function inventoryOptions(
  kind: PickerKind,
  inventory: ProxmoxInventory,
  { connection, node, pool, tags, content, guestType }: PickerNarrowing,
) {
  const here = (where: Located) => isConnection(connection, where);
  const several = inventory.instances.length > 1;
  const instances = inventory.instances.filter(here);

  if (kind === 'connection') {
    return {
      // A connection that cannot be read is still one to choose.
      options: instances.map(entry => ({
        id: entry.instance,
        label: entry.connectionTitle,
        description: described(
          entry.instance,
          entry.error && 'could not be read',
        ),
        pick: { connection: entry.connectionTitle },
      })),
      unavailable: [],
    };
  }

  // What is offered is what could be read; the rest is named.
  const unavailable = instances.flatMap(entry =>
    entry.error ? [named(entry, entry.error.message)] : [],
  );

  if (kind === 'node') {
    return {
      options: inventory.nodes.filter(here).map(entry => ({
        id: `${entry.instance}/${entry.node}`,
        label: entry.node,
        description: described(
          entry.status !== 'online' && entry.status,
          several && entry.connectionTitle,
        ),
        pick: { connection: entry.connectionTitle, node: entry.node },
      })),
      unavailable,
    };
  }

  if (kind === 'storage') {
    return {
      options: inventory.storages
        .filter(here)
        .filter(
          entry =>
            (!node || entry.nodes.includes(node)) &&
            (!content?.length ||
              content.some(held => entry.content.includes(held))),
        )
        .map(entry => ({
          id: `${entry.instance}/${entry.nodes.join(',')}/${entry.storage}`,
          label: entry.storage,
          description: described(
            entry.type,
            entry.shared ? 'shared' : entry.nodes.join(', '),
            several && entry.connectionTitle,
          ),
          pick: { connection: entry.connectionTitle, storage: entry.storage },
        })),
      unavailable,
    };
  }

  return {
    options: inventory.guests
      .filter(here)
      .filter(entry =>
        kind === 'template'
          ? entry.template && (!guestType || entry.type === guestType)
          : !entry.template &&
            entry.type === (kind === 'vm' ? 'vm' : 'container'),
      )
      .filter(
        entry =>
          (!node || entry.node === node) &&
          (!pool || entry.pool === pool) &&
          (!tags?.length ||
            tags.some(tag => entry.tags.some(has => sameText(has, tag)))),
      )
      .map(entry => ({
        id: `${entry.instance}/${entry.vmid}`,
        label: `${entry.name} (${entry.vmid})`,
        description: described(
          kind === 'template' &&
            (entry.type === 'vm' ? 'virtual machine' : 'container'),
          entry.node,
          several && entry.connectionTitle,
        ),
        pick: {
          connection: entry.connectionTitle,
          node: entry.node,
          vmid: entry.vmid,
          name: entry.name,
        },
      })),
    unavailable,
  };
}

/**
 * The options of a picker, by name, and what could not be read for them.
 * The connection is part of what an option shows when there are several.
 */
export function optionsOf(
  kind: PickerKind,
  sources: PickerSources,
  narrowing: PickerNarrowing = {},
): { options: PickerOption[]; unavailable: string[] } {
  let made: { options: PickerOption[]; unavailable: string[] } = {
    options: [],
    unavailable: [],
  };
  if (kind === 'pool') {
    made = sources.pools ? poolOptions(sources.pools, narrowing) : made;
  } else if (kind === 'osTemplate') {
    made = sources.osTemplates
      ? osTemplateOptions(sources.osTemplates, narrowing)
      : made;
  } else if (sources.inventory) {
    made = inventoryOptions(kind, sources.inventory, narrowing);
  }
  return {
    options: [...made.options].sort(
      (a, b) =>
        a.label.localeCompare(b.label, undefined, { numeric: true }) ||
        (a.description ?? '').localeCompare(b.description ?? ''),
    ),
    unavailable: made.unavailable,
  };
}

/** The part of a pick that the input of an action takes. */
function plainOf(kind: PickerKind, pick: Partial<ProxmoxPick>) {
  switch (kind) {
    case 'connection':
      return pick.connection;
    case 'node':
      return pick.node;
    case 'storage':
      return pick.storage;
    case 'pool':
      return pick.pool;
    case 'osTemplate':
      return pick.volid;
    default:
      return pick.vmid;
  }
}

/**
 * The value of the field for a pick: the whole address for a field of the
 * type `object`, and otherwise what the input of an action takes.
 */
export function valueOf(
  kind: PickerKind,
  type: unknown,
  pick: ProxmoxPick,
): ProxmoxPick | string | number | undefined {
  if (type === 'object') {
    return pick;
  }
  const plain = plainOf(kind, pick);
  return type === 'string' && plain !== undefined ? String(plain) : plain;
}

/** Whether the value of the field is this option. */
export function isValue(
  kind: PickerKind,
  value: unknown,
  option: PickerOption,
): boolean {
  if (value === undefined || value === null || value === '') {
    return false;
  }
  const same = (a: unknown, b: unknown) => String(a) === String(b);
  if (typeof value === 'object') {
    const picked = value as Partial<ProxmoxPick>;
    return (
      same(plainOf(kind, picked), plainOf(kind, option.pick)) &&
      (picked.connection === undefined ||
        picked.connection === option.pick.connection) &&
      (picked.node === undefined || picked.node === option.pick.node)
    );
  }
  return same(value, plainOf(kind, option.pick));
}

/**
 * What the options are limited to: the fixed values of the template, and
 * what the fields it names hold at the moment. A field that is empty limits
 * nothing. A field that holds a whole address also says which connection.
 */
export function narrowingOf(
  uiOptions: PickerUiOptions | undefined,
  formData: Record<string, unknown> | undefined,
): PickerNarrowing {
  const options = uiOptions ?? {};
  let followed: string | undefined;
  const follow = (field: string | undefined, part: keyof ProxmoxPick) => {
    const value = field ? formData?.[field] : undefined;
    if (value && typeof value === 'object') {
      const pick = value as Partial<ProxmoxPick>;
      followed = followed ?? pick.connection;
      return pick[part] === undefined ? undefined : String(pick[part]);
    }
    return value === undefined || value === null || value === ''
      ? undefined
      : String(value);
  };
  const narrowing: PickerNarrowing = {
    connection:
      options.connection ?? follow(options.connectionField, 'connection'),
    node: options.node ?? follow(options.nodeField, 'node'),
    pool: options.pool ?? follow(options.poolField, 'pool'),
    storage: options.storage ?? follow(options.storageField, 'storage'),
    tags: options.tags,
    content: options.content,
    guestType: options.guestType,
  };
  return { ...narrowing, connection: narrowing.connection ?? followed };
}
