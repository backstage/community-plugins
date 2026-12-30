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

/**
 * Re-exports Argo CD UI fixtures for the e2e/dev backend.
 * CI has no live Argo CD or cluster; these payloads are the justified
 * remaining mock (same data the previous start:mock clients used).
 *
 * Relative monorepo import: fixtures are not part of the published
 * `@backstage-community/plugin-argocd` export map.
 */
/* eslint-disable @backstage/no-relative-monorepo-imports */
export {
  DEV_INSTANCE_APPLICATIONS,
  mockIdRevisions,
} from '../../../argocd/dev/__data__';
export { mockArgoResources } from '../../../argocd/dev/__data__/argoRolloutsObjects';
/* eslint-enable @backstage/no-relative-monorepo-imports */

export const FIXTURE_CLUSTER_NAME = 'mock-cluster';

/** Custom resource plurals served as kubernetes `customresources` groups. */
export const ARGOCD_CUSTOM_RESOURCE_TYPES = [
  'analysisruns',
  'rollouts',
] as const;
