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

import { Entity } from '@backstage/catalog-model';
import {
  ApiBlueprint,
  createFrontendPlugin,
  discoveryApiRef,
  fetchApiRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import {
  EntityCardBlueprint,
  EntityContentBlueprint,
} from '@backstage/plugin-catalog-react/alpha';
import { FormFieldBlueprint } from '@backstage/plugin-scaffolder-react/alpha';
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';
import {
  PROXMOX_INSTANCE_ANNOTATION,
  PROXMOX_NODE_ANNOTATION,
  PROXMOX_POOL_ANNOTATION,
  PROXMOX_SEARCH_DOCUMENT_TYPE,
  PROXMOX_TAG_ANNOTATION,
  PROXMOX_VMID_ANNOTATION,
} from '@backstage-community/plugin-proxmox-common';
import { RiServerLine } from '@remixicon/react';
import { proxmoxApiRef } from './api/ProxmoxApi';
import { ProxmoxClient } from './api/ProxmoxClient';
import { rootRouteRef } from './routes';

/**
 * Whether an entity refers to a Proxmox instance, node, virtual machine or
 * container through one of the `proxmox.com/` annotations.
 *
 * @public
 */
export function isProxmoxAvailable(entity: Entity): boolean {
  const annotations = entity.metadata.annotations ?? {};
  return [
    PROXMOX_INSTANCE_ANNOTATION,
    PROXMOX_NODE_ANNOTATION,
    PROXMOX_VMID_ANNOTATION,
    PROXMOX_TAG_ANNOTATION,
    PROXMOX_POOL_ANNOTATION,
  ].some(name => Boolean(annotations[name]?.trim()));
}

const proxmoxApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: proxmoxApiRef,
      deps: { discoveryApi: discoveryApiRef, fetchApi: fetchApiRef },
      factory: ({ discoveryApi, fetchApi }) =>
        new ProxmoxClient({ discoveryApi, fetchApi }),
    }),
});

const proxmoxEntityCard = EntityCardBlueprint.make({
  name: 'details',
  params: {
    filter: isProxmoxAvailable,
    loader: () =>
      import('./components/ProxmoxCard').then(m => <m.ProxmoxCard />),
  },
});

const proxmoxEntityContent = EntityContentBlueprint.make({
  name: 'details',
  params: {
    path: '/proxmox',
    title: 'Proxmox',
    group: 'operation',
    filter: isProxmoxAvailable,
    loader: () =>
      import('./components/ProxmoxContent').then(m => <m.ProxmoxContent />),
  },
});

/** Shows the Proxmox resources among the results of the search page. */
const proxmoxSearchResultListItem = SearchResultListItemBlueprint.make({
  params: {
    icon: <RiServerLine />,
    predicate: result => result.type === PROXMOX_SEARCH_DOCUMENT_TYPE,
    component: () =>
      import('./search/ProxmoxSearchResultListItem').then(
        m => m.ProxmoxSearchResultListItem,
      ),
  },
});

const proxmoxPage = PageBlueprint.make({
  params: {
    path: '/proxmox',
    title: 'Proxmox',
    icon: <RiServerLine />,
    routeRef: rootRouteRef,
    loader: () =>
      import('./inventory/InventoryPage').then(m => <m.InventoryPage />),
  },
});

/**
 * Form fields for scaffolder templates that offer what Proxmox has instead
 * of asking for its name, as `ui:field: ProxmoxNodePicker` and so on.
 */
const proxmoxFormFields = [
  FormFieldBlueprint.make({
    name: 'connection-picker',
    params: {
      field: () =>
        import('./scaffolder/fields').then(m => m.proxmoxConnectionPicker),
    },
  }),
  FormFieldBlueprint.make({
    name: 'node-picker',
    params: {
      field: () => import('./scaffolder/fields').then(m => m.proxmoxNodePicker),
    },
  }),
  FormFieldBlueprint.make({
    name: 'vm-picker',
    params: {
      field: () => import('./scaffolder/fields').then(m => m.proxmoxVmPicker),
    },
  }),
  FormFieldBlueprint.make({
    name: 'container-picker',
    params: {
      field: () =>
        import('./scaffolder/fields').then(m => m.proxmoxContainerPicker),
    },
  }),
  FormFieldBlueprint.make({
    name: 'template-picker',
    params: {
      field: () =>
        import('./scaffolder/fields').then(m => m.proxmoxTemplatePicker),
    },
  }),
  FormFieldBlueprint.make({
    name: 'storage-picker',
    params: {
      field: () =>
        import('./scaffolder/fields').then(m => m.proxmoxStoragePicker),
    },
  }),
  FormFieldBlueprint.make({
    name: 'pool-picker',
    params: {
      field: () => import('./scaffolder/fields').then(m => m.proxmoxPoolPicker),
    },
  }),
  FormFieldBlueprint.make({
    name: 'os-template-picker',
    params: {
      field: () =>
        import('./scaffolder/fields').then(m => m.proxmoxOsTemplatePicker),
    },
  }),
];

/**
 * The Proxmox plugin for the new frontend system. Adds a "Proxmox" page with
 * the inventory of all connected instances to the navigation, and a card and
 * a "Proxmox" tab to the entity page of every entity with a `proxmox.com/`
 * annotation. Proxmox resources among the results of the search page are
 * shown as what they are, and scaffolder templates get form fields that
 * offer what Proxmox has.
 *
 * @public
 */
export const proxmoxPlugin = createFrontendPlugin({
  pluginId: 'proxmox',
  info: { packageJson: () => import('../package.json') },
  routes: { root: rootRouteRef },
  extensions: [
    proxmoxApi,
    proxmoxPage,
    proxmoxEntityCard,
    proxmoxEntityContent,
    proxmoxSearchResultListItem,
    ...proxmoxFormFields,
  ],
});
