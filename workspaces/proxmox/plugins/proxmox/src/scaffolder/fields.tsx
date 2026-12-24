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

import { makeFieldSchema } from '@backstage/plugin-scaffolder-react';
import { createFormField } from '@backstage/plugin-scaffolder-react/alpha';
import { PickerKind } from './options';
import { ProxmoxPicker } from './ProxmoxPicker';

type Zod = Parameters<
  NonNullable<Parameters<typeof makeFieldSchema>[0]['uiOptions']>
>[0];

/** What a pick is: the plain value an action takes, or the whole address. */
const pick = (z: Zod) =>
  z.union([
    z.string(),
    z.number(),
    z.object({
      connection: z.string().describe('Title of the Proxmox connection'),
      node: z.string().optional(),
      vmid: z.number().optional(),
      name: z.string().optional(),
      storage: z.string().optional(),
      pool: z.string().optional(),
      volid: z.string().optional(),
    }),
  ]);

const connection = (z: Zod) => ({
  connection: z
    .string()
    .optional()
    .describe('Offer only what this connection has: its title or host'),
  connectionField: z
    .string()
    .optional()
    .describe(
      'Offer only what the connection chosen in the field of this name has',
    ),
});

const node = (z: Zod) => ({
  node: z.string().optional().describe('Offer only what this node has'),
  nodeField: z
    .string()
    .optional()
    .describe('Offer only what the node chosen in the field of this name has'),
});

const guests = (z: Zod) =>
  z.object({
    ...connection(z),
    ...node(z),
    pool: z
      .string()
      .optional()
      .describe('Offer only the guests of this resource pool'),
    poolField: z
      .string()
      .optional()
      .describe(
        'Offer only the guests of the pool chosen in the field of this name',
      ),
    tags: z
      .array(z.string())
      .optional()
      .describe('Offer only the guests with at least one of these tags'),
  });

const field = <TUiOptions extends ReturnType<Zod['object']>>(
  name: string,
  kind: PickerKind,
  uiOptions: (z: Zod) => TUiOptions,
) =>
  createFormField({
    name,
    component: props => <ProxmoxPicker kind={kind} {...props} />,
    schema: makeFieldSchema({ output: pick, uiOptions }),
  });

/** `ui:field: ProxmoxConnectionPicker`: the configured connections. */
export const proxmoxConnectionPicker = field(
  'ProxmoxConnectionPicker',
  'connection',
  z => z.object({}),
);

/** `ui:field: ProxmoxNodePicker`: the nodes, of all connections or of one. */
export const proxmoxNodePicker = field('ProxmoxNodePicker', 'node', z =>
  z.object(connection(z)),
);

/** `ui:field: ProxmoxVmPicker`: the virtual machines that are no templates. */
export const proxmoxVmPicker = field('ProxmoxVmPicker', 'vm', guests);

/** `ui:field: ProxmoxContainerPicker`: the containers that are no templates. */
export const proxmoxContainerPicker = field(
  'ProxmoxContainerPicker',
  'container',
  guests,
);

/** `ui:field: ProxmoxTemplatePicker`: the guests that are templates. */
export const proxmoxTemplatePicker = field(
  'ProxmoxTemplatePicker',
  'template',
  z =>
    guests(z).extend({
      guestType: z
        .enum(['vm', 'container'])
        .optional()
        .describe(
          'Offer only the templates of virtual machines, or of containers',
        ),
    }),
);

/** `ui:field: ProxmoxStoragePicker`: the storages, by what they hold. */
export const proxmoxStoragePicker = field(
  'ProxmoxStoragePicker',
  'storage',
  z =>
    z.object({
      ...connection(z),
      ...node(z),
      content: z
        .array(z.string())
        .optional()
        .describe(
          'Offer only the storages that hold one of these, for example images, rootdir, backup, iso, vztmpl',
        ),
    }),
);

/** `ui:field: ProxmoxPoolPicker`: the resource pools. */
export const proxmoxPoolPicker = field('ProxmoxPoolPicker', 'pool', z =>
  z.object(connection(z)),
);

/** `ui:field: ProxmoxOsTemplatePicker`: the container templates. */
export const proxmoxOsTemplatePicker = field(
  'ProxmoxOsTemplatePicker',
  'osTemplate',
  z =>
    z.object({
      ...connection(z),
      ...node(z),
      storage: z
        .string()
        .optional()
        .describe('Offer only the templates on this storage'),
      storageField: z
        .string()
        .optional()
        .describe(
          'Offer only the templates on the storage chosen in the field of this name',
        ),
    }),
);
