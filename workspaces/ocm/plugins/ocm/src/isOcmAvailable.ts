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

import { ANNOTATION_PROVIDER_ID } from '@backstage-community/plugin-ocm-common';

/**
 * Returns true when the entity is an OCM-managed Kubernetes cluster.
 *
 * @public
 */
export function isOcmAvailable(entity: Entity): boolean {
  return Boolean(
    entity.kind.toLocaleLowerCase('en-US') === 'resource' &&
      entity.spec?.type === 'kubernetes-cluster' &&
      entity.metadata.annotations?.[ANNOTATION_PROVIDER_ID],
  );
}
