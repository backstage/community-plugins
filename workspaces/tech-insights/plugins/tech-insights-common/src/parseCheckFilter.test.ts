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

import { parseCheckFilter } from './parseCheckFilter';

describe('parseCheckFilter', () => {
  it('matches either a legacy filter or a nested expression', () => {
    const filter = parseCheckFilter([
      { kind: 'API' },
      {
        $any: [{ 'spec.type': 'service' }, { 'metadata.tags': ['Java', 'Go'] }],
      },
    ]);
    if (!filter.valid) {
      throw new Error(filter.message);
    }
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'test' },
    };
    expect(filter.matches(entity)).toBe(false);
    expect(filter.matches({ ...entity, kind: 'api' })).toBe(true);
    expect(
      filter.matches({ ...entity, metadata: { name: 'test', tags: ['go'] } }),
    ).toBe(true);
  });

  it('keeps the meaning of property values and supports filter predicates', () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'test',
        tags: ['java', 'go'],
        annotations: {
          'github.com/project-slug': 'backstage/backstage',
          'backstage.io/techdocs-ref': 'dir:.',
        },
        labels: { 'v1.0': 'yes', '2024': 'q1' },
      },
      spec: { type: 'service', public: true, replicas: 3 },
    };
    const matches = (filter: unknown) => {
      const parsed = parseCheckFilter(filter);
      if (!parsed.valid) {
        throw new Error(parsed.message);
      }
      return parsed.matches(entity);
    };

    expect(matches({ kind: 'component', 'spec.type': 'SERVICE' })).toBe(true);
    expect(matches({ 'spec.type': ['library', 'service'] })).toBe(true);
    expect(matches({ 'spec.type': ['library', 'website'] })).toBe(false);
    expect(matches({ 'metadata.tags': 'Go' })).toBe(true);
    expect(matches({ 'metadata.tags': ['rust', 'go'] })).toBe(true);
    expect(matches({ 'metadata.tags': 'rust' })).toBe(false);
    expect(matches({ 'spec.owner': 'team-a' })).toBe(false);
    expect(matches({ 'spec.public': true, 'spec.replicas': 3 })).toBe(true);
    expect(matches({ 'spec.public': false })).toBe(false);
    expect(matches({ 'spec.type': { $in: ['service', 'website'] } })).toBe(
      true,
    );
    expect(
      matches({
        'metadata.annotations.github.com/project-slug': { $exists: true },
      }),
    ).toBe(true);
    expect(
      matches({ "metadata.annotations['backstage.io/techdocs-ref']": 'dir:.' }),
    ).toBe(true);
    expect(
      matches({ 'metadata.annotations["backstage.io/techdocs-ref"]': 'dir:.' }),
    ).toBe(true);
    expect(matches({ "metadata.labels['v1.0']": 'yes' })).toBe(true);
    expect(matches({ "metadata.labels['2024']": 'q1' })).toBe(true);
    expect(matches({ 'spec.replicas': '3', 'metadata.tags': 'GO' })).toBe(true);
    expect(matches({ $not: { $not: { kind: 'component' } } })).toBe(true);
    expect(matches({ $not: { 'spec.type': 'library' } })).toBe(true);
    expect(matches({ $all: [] })).toBe(true);
    expect(matches({ $any: [] })).toBe(false);
    expect(matches([])).toBe(false);
  });

  it.each([
    [{ $all: { kind: 'Component' } }, 'filter.$all must be a list of filters'],
    [
      { $any: [{ kind: 'API' }, { $typo: 'x' }] },
      'Unknown filter operator $typo at filter.$any[1]',
    ],
    [
      { $not: { 'spec.type': { value: 'service' } } },
      'Invalid value for spec.type at filter.$not. Expected a value, a list of values or a value matcher ($exists, $in, $contains, $hasPrefix)',
    ],
    [{ kind: null }, 'Invalid value for kind at filter'],
    [{ $not: [{ kind: 'API' }] }, 'filter.$not must be a filter object'],
    [
      { $not: { kind: 'API' }, 'metadata.name': 'example' },
      '$not must be the only key at filter',
    ],
    [
      { $all: [{ kind: 'API' }], $any: [{ kind: 'API' }] },
      '$all must be the only key at filter',
    ],
    [[{ $any: [null] }], 'filter.$any[0].$any[0] must be a filter object'],
    ['component', 'filter must be a filter object'],
    [
      { 'metadata.tags[1]': 'go' },
      'Unsupported property path metadata.tags[1]',
    ],
    [{ 'metadata.tags.0': 'go' }, 'Unsupported property path metadata.tags.0'],
    [
      { 'metadata.labels.2024': 'q1' },
      "Unsupported property path metadata.labels.2024. Array indexes are not supported. Quote keys with a part that is all digits, as in ['2024'] or ['v1.0']",
    ],
    [
      { 'metadata.labels.v1.0': 'yes' },
      'Unsupported property path metadata.labels.v1.0. Array indexes are not supported.',
    ],
    [
      { 'metadata..name': 'x' },
      "Unsupported property path metadata..name. Quote keys that contain special characters, as in ['key']",
    ],
    [
      { $not: { 'spec.items[0].name': 'x' } },
      'Unsupported property path spec.items[0].name',
    ],
    [{ 'spec..type': 'service' }, 'Unsupported property path spec..type'],
    [
      { 'spec.type': ['service', null] },
      'Invalid value for spec.type at filter. Lists may only contain',
    ],
    [
      [{ kind: 'API' }, { 'spec.type': ['service', ['x']] }],
      'Invalid value for spec.type at filter.$any[1]',
    ],
  ])('rejects %j', (filter, message) => {
    expect(parseCheckFilter(filter)).toEqual({
      valid: false,
      message: expect.stringContaining(message),
    });
  });

  it('rejects self-referencing filters', () => {
    const filter: { $not?: unknown } = {};
    filter.$not = filter;
    expect(parseCheckFilter(filter)).toEqual({
      valid: false,
      message: expect.stringContaining('nested too deeply'),
    });
  });
});
