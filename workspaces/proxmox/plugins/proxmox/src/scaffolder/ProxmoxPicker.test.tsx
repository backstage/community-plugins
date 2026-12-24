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

import { renderInTestApp } from '@backstage/frontend-test-utils';
import {
  ProxmoxInventory,
  ProxmoxOsTemplateList,
  ProxmoxPoolList,
} from '@backstage-community/plugin-proxmox-common';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { inventory } from '../__fixtures__/inventory';
import { proxmoxApiRef } from '../api/ProxmoxApi';
import { PickerKind, PickerUiOptions } from './options';
import { ProxmoxPicker } from './ProxmoxPicker';

const HOMELAB = {
  connectionTitle: 'Homelab',
  instance: 'pve.example.com:8006',
};
const OFFICE = {
  connectionTitle: 'Office',
  instance: 'office.example.com:8006',
};
const DEBIAN = 'local:vztmpl/debian-12-standard_12.7-1_amd64.tar.zst';

const pools: ProxmoxPoolList = {
  pools: [
    { ...HOMELAB, pool: 'team-a', comment: 'The A team' },
    { ...HOMELAB, pool: 'team-b' },
    { ...OFFICE, pool: 'finance' },
  ],
  unavailable: [],
};

const osTemplates: ProxmoxOsTemplateList = {
  templates: [
    {
      ...HOMELAB,
      storage: 'local',
      nodes: ['pve1'],
      volid: DEBIAN,
      name: 'debian-12-standard_12.7-1_amd64.tar.zst',
      size: 126 * 1024 ** 2,
    },
    {
      ...HOMELAB,
      storage: 'nfs',
      nodes: ['pve1', 'pve2'],
      volid: 'nfs:vztmpl/alpine-3.20-default_20240908_amd64.tar.xz',
      name: 'alpine-3.20-default_20240908_amd64.tar.xz',
    },
    {
      ...OFFICE,
      storage: 'tank',
      nodes: ['office1'],
      volid: 'tank:vztmpl/ubuntu-24.04-standard_24.04-2_amd64.tar.zst',
      name: 'ubuntu-24.04-standard_24.04-2_amd64.tar.zst',
    },
  ],
  unavailable: [],
};

// The guests of the fixture, the two of the database team in a pool.
const pooled: ProxmoxInventory = {
  ...inventory,
  guests: inventory.guests.map(guest =>
    guest.tags.includes('db') || guest.tags.includes('cache')
      ? { ...guest, pool: 'team-a' }
      : guest,
  ),
};

type FieldSpec = {
  name: string;
  kind: PickerKind;
  title: string;
  type?: string;
  options?: PickerUiOptions;
  required?: boolean;
  rawErrors?: string[];
};

/** The fields as a form shows them: each sees the values of all. */
function Form(props: {
  fields: FieldSpec[];
  initial?: Record<string, unknown>;
  onData: (data: Record<string, unknown>) => void;
}) {
  const { onData } = props;
  const [data, setData] = useState(props.initial ?? {});
  useEffect(() => onData(data), [data, onData]);
  return (
    <>
      {props.fields.map(field => (
        <ProxmoxPicker
          key={field.name}
          name={field.name}
          kind={field.kind}
          schema={{ type: field.type ?? 'string', title: field.title }}
          uiSchema={{ 'ui:options': field.options }}
          required={field.required}
          rawErrors={field.rawErrors}
          formData={data[field.name]}
          formContext={{ formData: data }}
          onChange={value =>
            setData(previous => {
              const { [field.name]: _, ...rest } = previous;
              return value === undefined
                ? rest
                : { ...rest, [field.name]: value };
            })
          }
        />
      ))}
    </>
  );
}

async function renderForm(
  fields: FieldSpec[],
  options?: {
    initial?: Record<string, unknown>;
    api?: Record<string, unknown>;
  },
) {
  const onData = jest.fn();
  const api = {
    getInventory: jest.fn(async () => pooled),
    getPools: jest.fn(async () => pools),
    getOsTemplates: jest.fn(async () => osTemplates),
    ...options?.api,
  };
  await renderInTestApp(
    <Form fields={fields} initial={options?.initial} onData={onData} />,
    { apis: [[proxmoxApiRef, api]] },
  );
  return { api, data: () => onData.mock.lastCall?.[0] };
}

const field = (title: string) =>
  screen.findByRole('combobox', { name: new RegExp(`^${title}`) });

/** Opens the list of a picker, also when it already has the focus. */
async function open(title: string) {
  const input = await field(title);
  await userEvent.click(input);
  if (input.getAttribute('aria-expanded') !== 'true') {
    await userEvent.keyboard('{ArrowDown}');
  }
}

/** What a picker lists when it is opened. */
async function offered(title: string) {
  await open(title);
  const texts = (await screen.findAllByRole('option')).map(
    option => option.textContent,
  );
  await userEvent.keyboard('{Escape}');
  return texts;
}

async function pick(title: string, option: RegExp) {
  await open(title);
  // By all an option shows: its name alone can be that of another.
  const found = (await screen.findAllByRole('option')).find(candidate =>
    option.test(candidate.textContent ?? ''),
  );
  expect(found).toBeDefined();
  await userEvent.click(found!);
}

describe('ProxmoxPicker', () => {
  it('offers what Proxmox has, by kind, and only what the template narrows it to', async () => {
    const { api } = await renderForm([
      { name: 'connection', kind: 'connection', title: 'Connection' },
      { name: 'node', kind: 'node', title: 'Node' },
      {
        name: 'homelabNode',
        kind: 'node',
        title: 'Homelab node',
        options: { connection: 'homelab' },
      },
      { name: 'vm', kind: 'vm', title: 'Virtual machine' },
      { name: 'container', kind: 'container', title: 'Container' },
      { name: 'template', kind: 'template', title: 'Template' },
      {
        name: 'containerTemplate',
        kind: 'template',
        title: 'Base container',
        options: { guestType: 'container' },
      },
      {
        name: 'tagged',
        kind: 'container',
        title: 'Tagged',
        options: { tags: ['DEV', 'web'] },
      },
      {
        name: 'teamVm',
        kind: 'vm',
        title: 'Team machine',
        options: { pool: 'team-a' },
      },
      {
        name: 'disk',
        kind: 'storage',
        title: 'Disk storage',
        options: { content: ['rootdir'] },
      },
      {
        name: 'nodeStorage',
        kind: 'storage',
        title: 'Storage of pve1',
        options: { connection: 'https://pve.example.com:8006', node: 'pve1' },
      },
      { name: 'pool', kind: 'pool', title: 'Pool' },
      {
        name: 'officePool',
        kind: 'pool',
        title: 'Office pool',
        options: { connection: 'office.example.com:8006' },
      },
      {
        name: 'os',
        kind: 'osTemplate',
        title: 'OS template',
        options: { node: 'pve1' },
      },
      {
        name: 'nfsOs',
        kind: 'osTemplate',
        title: 'NFS template',
        options: { storage: 'nfs' },
      },
    ]);

    expect(await offered('Connection')).toEqual([
      'Homelabpve.example.com:8006',
      'Officeoffice.example.com:8006',
    ]);
    // All nodes of all connections, each with its connection.
    expect(await offered('Node')).toEqual([
      'office1Office',
      'pve1Homelab',
      'pve2offline · Homelab',
    ]);
    expect(await offered('Homelab node')).toEqual([
      'pve1Homelab',
      'pve2offline · Homelab',
    ]);

    expect(await offered('Virtual machine')).toEqual([
      'db-01 (101)pve1 · Homelab',
      'web-01 (100)pve1 · Homelab',
    ]);
    expect(await offered('Container')).toEqual([
      'cache-01 (201)pve2 · Homelab',
      'files (100)office1 · Office',
      'web-proxy (202)pve2 · Homelab',
    ]);
    expect(await offered('Template')).toEqual([
      'debian-12 (900)virtual machine · pve1 · Homelab',
    ]);
    // The fixture has no container that is a template.
    expect(await field('Base container')).toHaveAttribute(
      'placeholder',
      'There is no template to choose from',
    );
    expect(await offered('Tagged')).toEqual([
      'cache-01 (201)pve2 · Homelab',
      'web-proxy (202)pve2 · Homelab',
    ]);
    expect(await offered('Team machine')).toEqual([
      'db-01 (101)pve1 · Homelab',
    ]);

    expect(await offered('Disk storage')).toEqual([
      'nfsnfs · shared · Homelab',
      'tankzfspool · office1 · Office',
    ]);
    expect(await offered('Storage of pve1')).toEqual([
      'localdir · pve1 · Homelab',
      'nfsnfs · shared · Homelab',
    ]);

    expect(await offered('Pool')).toEqual([
      'financeOffice',
      'team-aThe A team · Homelab',
      'team-bHomelab',
    ]);
    expect(await offered('Office pool')).toEqual(['financeOffice']);
    expect(await offered('OS template')).toEqual([
      'alpine-3.20-default_20240908_amd64.tar.xznfs · Homelab',
      'debian-12-standard_12.7-1_amd64.tar.zstlocal · 126 MiB · Homelab',
    ]);
    expect(await offered('NFS template')).toEqual([
      'alpine-3.20-default_20240908_amd64.tar.xznfs · Homelab',
    ]);

    // Searchable by what an option shows, the connection included.
    await userEvent.type(await field('Node'), 'home');
    expect(
      (await screen.findAllByRole('option')).map(option => option.textContent),
    ).toEqual(['pve1Homelab', 'pve2offline · Homelab']);

    // Each field reads the list it needs, and no other.
    expect(api.getPools).toHaveBeenCalledTimes(2);
    expect(api.getOsTemplates).toHaveBeenCalledTimes(2);
    expect(api.getInventory).toHaveBeenCalledTimes(11);
  });

  it('follows other fields, clears what is no longer offered, and yields what the action takes or the whole address', async () => {
    const { data } = await renderForm(
      [
        { name: 'connection', kind: 'connection', title: 'Connection' },
        {
          name: 'node',
          kind: 'node',
          title: 'Node',
          options: { connectionField: 'connection' },
          required: true,
        },
        {
          name: 'vm',
          kind: 'vm',
          title: 'Virtual machine',
          type: 'object',
          options: { connectionField: 'connection', nodeField: 'node' },
        },
        {
          name: 'vmid',
          kind: 'container',
          title: 'Container',
          type: 'number',
        },
        { name: 'pool', kind: 'pool', title: 'Pool' },
        {
          name: 'pooled',
          kind: 'container',
          title: 'Team container',
          options: { poolField: 'pool' },
        },
        {
          name: 'storage',
          kind: 'storage',
          title: 'Storage',
          type: 'object',
        },
        {
          name: 'ostemplate',
          kind: 'osTemplate',
          title: 'OS template',
          options: { nodeField: 'vm' },
        },
        { name: 'gone', kind: 'node', title: 'Gone' },
      ],
      { initial: { gone: 'pve9' } },
    );

    // A value that is not on the list does not stay in the form.
    await field('Gone');
    expect(await offered('Gone')).toHaveLength(3);
    expect(data()).toEqual({});
    // Only the node is required, and marked so.
    expect(screen.getAllByText(/Required/)).toHaveLength(1);

    // While the field it follows is empty, a picker is not narrowed.
    expect(await offered('Node')).toHaveLength(3);
    await pick('Connection', /Office/);
    expect(await offered('Node')).toEqual(['office1Office']);
    await pick('Node', /office1/);
    expect(data()).toEqual({ connection: 'Office', node: 'office1' });

    // Another connection: its nodes, and the node of the first is gone.
    await pick('Connection', /Homelab/);
    expect(data()).toEqual({ connection: 'Homelab' });
    expect(await offered('Node')).toEqual([
      'pve1Homelab',
      'pve2offline · Homelab',
    ]);
    await pick('Node', /pve1/);

    await pick('Virtual machine', /web-01/);
    expect(data()).toEqual({
      connection: 'Homelab',
      node: 'pve1',
      vm: { connection: 'Homelab', node: 'pve1', vmid: 100, name: 'web-01' },
    });

    // A field that holds a whole address is followed for its part.
    expect(await offered('OS template')).toEqual([
      'alpine-3.20-default_20240908_amd64.tar.xznfs · Homelab',
      'debian-12-standard_12.7-1_amd64.tar.zstlocal · 126 MiB · Homelab',
    ]);
    await pick('OS template', /debian/);
    expect(data().ostemplate).toBe(DEBIAN);

    await pick('Node', /pve2/);
    expect(data()).toEqual({
      connection: 'Homelab',
      node: 'pve2',
      ostemplate: DEBIAN,
    });

    await pick('Container', /cache-01/);
    expect(data().vmid).toBe(201);

    expect(await offered('Team container')).toHaveLength(3);
    await pick('Pool', /team-a/);
    expect(data().pool).toBe('team-a');
    expect(await offered('Team container')).toEqual([
      'cache-01 (201)pve2 · Homelab',
    ]);

    // Two storages of two nodes have one name: the one clicked stays.
    await pick('Storage', /local.*pve2/);
    expect(data().storage).toEqual({ connection: 'Homelab', storage: 'local' });
    expect(await field('Storage')).toHaveValue('local');
    await open('Storage');
    expect(
      (await screen.findAllByRole('option', { selected: true })).map(
        option => option.textContent,
      ),
    ).toEqual(['localpve2 · Homelab']);
  });

  it('says what could not be read, and takes a typed value when nothing could', async () => {
    const denied = async () => {
      throw new Error(
        'You are not allowed to view the Proxmox inventory; it requires the "proxmox.inventory.read" permission',
      );
    };
    const { data } = await renderForm(
      [
        { name: 'node', kind: 'node', title: 'Node', required: true },
        { name: 'vmid', kind: 'vm', title: 'VMID', type: 'number' },
        { name: 'vm', kind: 'vm', title: 'Machine', type: 'object' },
        {
          name: 'pool',
          kind: 'pool',
          title: 'Pool',
          rawErrors: ['is a required property'],
        },
      ],
      {
        api: {
          getInventory: denied,
          getPools: async (): Promise<ProxmoxPoolList> => ({
            pools: [{ ...HOMELAB, pool: 'team-a' }],
            unavailable: [
              {
                ...OFFICE,
                error: { name: 'Error', message: 'no route to host' },
              },
            ],
          }),
        },
      },
    );

    // The reason, and a text field in place of the list.
    const node = await screen.findByRole('textbox', { name: /^Node/ });
    expect(node).toBeRequired();
    expect(
      screen.getAllByText(
        /The list could not be read from Proxmox: You are not allowed to view the Proxmox inventory.*Enter the value instead/,
      ),
    ).toHaveLength(2);
    await userEvent.type(node, 'pve9');
    const vmid = screen.getByRole('textbox', { name: /^VMID/ });
    await userEvent.type(vmid, '105');
    expect(data()).toEqual({ node: 'pve9', vmid: 105 });
    await userEvent.clear(node);
    expect(data()).toEqual({ vmid: 105 });

    // An address cannot be typed: the reason alone.
    expect(screen.queryByRole('textbox', { name: /^Machine/ })).toBeNull();
    expect(screen.queryByRole('combobox', { name: /^Machine/ })).toBeNull();
    expect(screen.getByText('Machine')).toBeInTheDocument();

    // What could be read is offered, and what could not is named.
    expect(await offered('Pool')).toEqual(['team-aHomelab']);
    expect(
      screen.getByText(
        'Not listed, because it could not be read: Office: no route to host',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('is a required property')).toBeInTheDocument();
  });
});
