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

import { CompoundEntityRef } from '@backstage/catalog-model';
import { FactRetriever } from '@backstage-community/plugin-tech-insights-node';

type EntityFilter = NonNullable<FactRetriever['entityFilter']>;
type EntityFilterClause = Record<string, string | symbol | (string | symbol)[]>;

interface EntityGroup {
  kind: string;
  namespace: string;
  /** Names keyed by their lower-case form, to drop duplicates */
  names: Map<string, string>;
}

/**
 * Narrows a fact retriever's entity filter down to the given entities.
 *
 * The entities are grouped by kind and namespace, so the filter repeats only
 * the names and stays short when it is sent to the catalog. Each clause keeps
 * its own conditions (e.g. `spec.type` or an annotation check), so the catalog
 * still decides whether an entity matches them. A clause that restricts kind,
 * namespace or name to other values is dropped for that group, so a retriever
 * declared for components does not run for a system that shares the name.
 *
 * @returns the narrowed filter, or `undefined` if no clause can match any of the entities
 */
export function scopeEntityFilter(
  entityFilter: FactRetriever['entityFilter'],
  entityRefs: CompoundEntityRef[],
): EntityFilter | undefined {
  const groups = groupByKindAndNamespace(entityRefs);
  const clauses = toClauses(entityFilter).flatMap(clause =>
    groups.flatMap(group => scopeClause(clause, group)),
  );
  return clauses.length > 0 ? clauses : undefined;
}

function groupByKindAndNamespace(
  entityRefs: CompoundEntityRef[],
): EntityGroup[] {
  const groups = new Map<string, EntityGroup>();
  for (const { kind, namespace, name } of entityRefs) {
    const key = `${kind}:${namespace}`.toLocaleLowerCase('en-US');
    const group = groups.get(key) ?? { kind, namespace, names: new Map() };
    const nameKey = name.toLocaleLowerCase('en-US');
    if (!group.names.has(nameKey)) group.names.set(nameKey, name);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function scopeClause(
  clause: EntityFilterClause,
  group: EntityGroup,
): EntityFilterClause[] {
  const scoped: EntityFilterClause = {};
  let names = [...group.names.values()];
  for (const [key, value] of Object.entries(clause)) {
    switch (key.toLocaleLowerCase('en-US')) {
      case 'kind':
        if (!matches(value, group.kind)) return [];
        break;
      case 'metadata.namespace':
        if (!matches(value, group.namespace)) return [];
        break;
      case 'metadata.name':
        names = names.filter(name => matches(value, name));
        break;
      default:
        scoped[key] = value;
    }
  }
  if (names.length === 0) return [];
  return [
    {
      ...scoped,
      kind: group.kind,
      'metadata.namespace': group.namespace,
      'metadata.name': names,
    },
  ];
}

function toClauses(
  entityFilter: FactRetriever['entityFilter'],
): EntityFilterClause[] {
  if (!entityFilter) return [{}];
  if (!Array.isArray(entityFilter)) return [entityFilter];
  return entityFilter.length > 0 ? entityFilter : [{}];
}

/** Catalog filters compare values case-insensitively; symbols mean "exists". */
function matches(
  value: string | symbol | (string | symbol)[],
  expected: string,
): boolean {
  return [value]
    .flat()
    .some(
      it =>
        typeof it === 'symbol' ||
        it.toLocaleLowerCase('en-US') === expected.toLocaleLowerCase('en-US'),
    );
}
