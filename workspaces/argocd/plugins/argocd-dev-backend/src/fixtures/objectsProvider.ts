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

import type { ObjectsByEntityResponse } from '@backstage/plugin-kubernetes-common';
import type { KubernetesObjectsProvider } from '@backstage/plugin-kubernetes-node';

import {
  ARGOCD_CUSTOM_RESOURCE_TYPES,
  FIXTURE_CLUSTER_NAME,
  mockArgoResources,
} from './fixtureData';

function buildFixtureResources(): ObjectsByEntityResponse['items'][number]['resources'] {
  return Object.entries(mockArgoResources).flatMap(([type, resources]) => {
    if (
      ARGOCD_CUSTOM_RESOURCE_TYPES.includes(
        type as (typeof ARGOCD_CUSTOM_RESOURCE_TYPES)[number],
      )
    ) {
      return {
        type: 'customresources' as const,
        resources,
      };
    }
    return {
      type: type.toLocaleLowerCase('en-US'),
      resources,
    };
  }) as ObjectsByEntityResponse['items'][number]['resources'];
}

function buildFixtureResponse(): ObjectsByEntityResponse {
  return {
    items: [
      {
        cluster: { name: FIXTURE_CLUSTER_NAME },
        resources: buildFixtureResources(),
        podMetrics: [],
        errors: [],
      },
    ],
  };
}

/**
 * Serves Argo Rollouts e2e fixture resources through kubernetes-backend so the
 * frontend talks to discovery → :7007 instead of in-browser mocks.
 */
export const fixtureKubernetesObjectsProvider: KubernetesObjectsProvider = {
  async getKubernetesObjectsByEntity() {
    return buildFixtureResponse();
  },
  async getCustomResourcesByEntity() {
    return buildFixtureResponse();
  },
};
