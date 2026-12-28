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
import { InputError, isError } from '@backstage/errors';
import {
  filterPredicateToFilterFunction,
  parseFilterPredicate,
} from '@backstage/filter-predicates';

const MAX_DEPTH = 32;

function isPrimitive(value: unknown): value is string | number | boolean {
  return ['string', 'number', 'boolean'].includes(typeof value);
}

const PATH_SEGMENT = /^(?:\.?([^.[\]'"]+)|\[(['"])(.*?)\2\])/;

// Keys with dots can be written dotted or quoted, e.g.
// metadata.annotations['a.b/c']. Filter predicates resolve dotted keys, so
// quoted segments are translated. Segments that are all digits look like
// array indexes, which filter predicates cannot resolve, so they are rejected
// instead of silently never matching. Keys with a part that is all digits
// must be quoted, e.g. metadata.labels['2024'] or metadata.labels['v1.0'].
function toPropertyPath(path: string): string {
  const segments: string[] = [];
  let rest = path;
  while (rest) {
    const match = PATH_SEGMENT.exec(rest);
    const digitSegment = match?.[1] !== undefined && /^\d+$/.test(match[1]);
    if (digitSegment || (!match && /^\.?\[\d+\]/.test(rest))) {
      throw new InputError(
        `Unsupported property path ${path}. Array indexes are not supported. Quote keys with a part that is all digits, as in ['2024'] or ['v1.0']`,
      );
    }
    if (!match) {
      throw new InputError(
        `Unsupported property path ${path}. Quote keys that contain special characters, as in ['key']`,
      );
    }
    segments.push(match[1] ?? match[3]);
    rest = rest.slice(match[0].length);
  }
  return segments.join('.');
}

function isInputError(error: unknown): error is Error {
  // filter-predicates may bring its own copy of @backstage/errors
  return isError(error) && error.name === 'InputError';
}

// Check filters predate filter predicates. Keep their meaning: a list of
// values matches any of them, and a value also matches an entity list that
// contains it. Value matchers such as `$in` are validated on their own, so
// that errors name the property.
function toPropertyPredicate(
  path: string,
  value: unknown,
  filterPath: string,
): unknown {
  const key = toPropertyPath(path);
  if (isPrimitive(value)) {
    return { $any: [{ [key]: value }, { [key]: { $contains: value } }] };
  }
  if (Array.isArray(value)) {
    if (!value.every(isPrimitive)) {
      throw new InputError(
        `Invalid value for ${path} at ${filterPath}. Lists may only contain strings, numbers and booleans`,
      );
    }
    return {
      $any: [
        { [key]: { $in: value } },
        { [key]: { $contains: { $any: value } } },
      ],
    };
  }
  try {
    return parseFilterPredicate({ [key]: value });
  } catch (error) {
    if (isInputError(error)) {
      throw new InputError(
        `Invalid value for ${path} at ${filterPath}. Expected a value, a list of values or a value matcher ($exists, $in, $contains, $hasPrefix)`,
      );
    }
    throw error;
  }
}

function toPredicate(filter: unknown, path: string, depth = 0): unknown {
  if (depth > MAX_DEPTH) {
    throw new InputError(`${path} is nested too deeply`);
  }
  if (!filter || typeof filter !== 'object' || Array.isArray(filter)) {
    throw new InputError(`${path} must be a filter object`);
  }

  const entries = Object.entries(filter);
  const operator = entries.find(([key]) => key.startsWith('$'));
  if (!operator) {
    return {
      $all: entries.map(([key, value]) =>
        toPropertyPredicate(key, value, path),
      ),
    };
  }
  const [key, operand] = operator;
  if (entries.length !== 1) {
    throw new InputError(`${key} must be the only key at ${path}`);
  }
  if (key === '$not') {
    return { $not: toPredicate(operand, `${path}.$not`, depth + 1) };
  }
  if (key !== '$all' && key !== '$any') {
    throw new InputError(`Unknown filter operator ${key} at ${path}`);
  }
  if (!Array.isArray(operand)) {
    throw new InputError(`${path}.${key} must be a list of filters`);
  }
  return {
    [key]: operand.map((child, i) =>
      toPredicate(child, `${path}.${key}[${i}]`, depth + 1),
    ),
  };
}

/**
 * The result of {@link parseCheckFilter}.
 *
 * @public
 */
export type CheckFilterParseResult =
  | { valid: true; matches: (entity: Entity) => boolean }
  | { valid: false; message: string };

const parsedFilters = new WeakMap<object, CheckFilterParseResult>();

function parse(filter: unknown): CheckFilterParseResult {
  try {
    const expression = Array.isArray(filter) ? { $any: filter } : filter;
    const predicate = parseFilterPredicate(toPredicate(expression, 'filter'));
    return {
      valid: true,
      matches: filterPredicateToFilterFunction<Entity>(predicate),
    };
  } catch (error) {
    if (isInputError(error)) {
      return { valid: false, message: error.message };
    }
    throw error;
  }
}

/**
 * Parses a Tech Insights check filter into an entity matcher.
 *
 * @remarks
 *
 * Check filters are filter predicates, see `@backstage/filter-predicates`.
 * The deprecated forms of {@link LegacyCheckFilter} keep working: a top-level
 * array matches if any of its filters match, a property value that is a list
 * matches any of its values, and a single value also matches an entity list
 * that contains it. Keys with dots can be written dotted or quoted. Keys with
 * a part that is all digits must be quoted, as in `metadata.labels['2024']`
 * or `metadata.labels['v1.0']`.
 *
 * Results are cached per filter object, so a filter should not be changed
 * after it has been parsed.
 *
 * @public
 */
export function parseCheckFilter(filter: unknown): CheckFilterParseResult {
  if (typeof filter !== 'object' || filter === null) {
    return parse(filter);
  }
  let parsed = parsedFilters.get(filter);
  if (!parsed) {
    parsed = parse(filter);
    parsedFilters.set(filter, parsed);
  }
  return parsed;
}
