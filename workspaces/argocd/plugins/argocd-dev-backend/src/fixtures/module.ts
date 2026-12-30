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

import { createBackendModule } from '@backstage/backend-plugin-api';
import {
  kubernetesClusterSupplierExtensionPoint,
  kubernetesObjectsProviderExtensionPoint,
} from '@backstage/plugin-kubernetes-node';

import { fixtureKubernetesClusterSupplier } from './clusterSupplier';
import { fixtureKubernetesObjectsProvider } from './objectsProvider';

/**
 * Wires fixture cluster / objects into kubernetes-backend for local and
 * Playwright e2e (no live cluster required).
 */
export const argocdFixtureKubernetesModule = createBackendModule({
  pluginId: 'kubernetes',
  moduleId: 'argocdFixtures',
  register(env) {
    env.registerInit({
      deps: {
        objects: kubernetesObjectsProviderExtensionPoint,
        clusters: kubernetesClusterSupplierExtensionPoint,
      },
      async init({ objects, clusters }) {
        objects.addObjectsProvider(fixtureKubernetesObjectsProvider);
        clusters.addClusterSupplier(fixtureKubernetesClusterSupplier);
      },
    });
  },
});
