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
  DEFAULT_NAMESPACE,
  Entity,
  parseEntityRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import {
  ANNOTATION_ADR_ENTITY,
  ANNOTATION_ADR_LOCATION,
} from '@backstage-community/plugin-adr-common';

const getAnnotation = (entity: Entity, annotation: string) =>
  entity.metadata.annotations?.[annotation]?.trim();

/**
 * Utility function to determine if the given entity has ADRs, either of its
 * own or of another entity referenced with the `backstage.io/adr-entity`
 * annotation.
 * @public
 */
export const isAdrAvailable = (entity: Entity) =>
  Boolean(
    getAnnotation(entity, ANNOTATION_ADR_LOCATION) ||
      getAnnotation(entity, ANNOTATION_ADR_ENTITY),
  );

/**
 * Returns the ref of the entity whose ADRs are shown for the given entity:
 * the entity itself when it has an ADR location, otherwise the entity
 * referenced with the `backstage.io/adr-entity` annotation.
 */
export const getAdrEntityRef = (entity: Entity): string | undefined => {
  if (getAnnotation(entity, ANNOTATION_ADR_LOCATION)) {
    return stringifyEntityRef(entity);
  }
  const adrEntity = getAnnotation(entity, ANNOTATION_ADR_ENTITY);
  if (!adrEntity) {
    return undefined;
  }
  return stringifyEntityRef(
    parseEntityRef(adrEntity, {
      defaultKind: entity.kind,
      defaultNamespace: entity.metadata.namespace ?? DEFAULT_NAMESPACE,
    }),
  );
};
