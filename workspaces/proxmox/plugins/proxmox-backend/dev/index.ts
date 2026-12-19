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
import { createBackend } from '@backstage/backend-defaults';
import { mockServices } from '@backstage/backend-test-utils';

const backend = createBackend();

backend.add(mockServices.auth.factory());
backend.add(mockServices.httpAuth.factory());
backend.add(mockServices.userInfo.factory());

// A real catalog, so that the frontend dev app can load its data from here.
// The entities are configured in the app-config.yaml of this workspace.
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
);

// Ingests the configured Proxmox instances into the catalog. The entity types
// are enabled in the app-config.yaml of this workspace.
backend.add(
  import('@backstage-community/plugin-catalog-backend-module-proxmox'),
);

backend.add(import('@backstage/plugin-scaffolder-backend'));

// Search, with the Proxmox resources in its index. The index is kept in
// memory and filled a few seconds after the start.
backend.add(import('@backstage/plugin-search-backend'));
backend.add(
  import('@backstage-community/plugin-search-backend-module-proxmox'),
);

// Where the Proxmox plugin sends what it tells owners about their guests,
// when the app-config.yaml of this workspace asks for notifications.
backend.add(import('@backstage/plugin-notifications-backend'));

backend.add(import('../src'));

backend.start();
