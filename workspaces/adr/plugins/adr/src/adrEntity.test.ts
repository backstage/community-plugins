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
import { getAdrEntityRef, isAdrAvailable } from './adrEntity';

const createEntity = (
  annotations: Record<string, string>,
  namespace?: string,
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'service', namespace, annotations },
});

describe('adrEntity', () => {
  it('uses the ADRs of the entity itself or of the referenced entity', () => {
    const own = createEntity({ 'backstage.io/adr-location': 'docs/adrs' });
    expect(isAdrAvailable(own)).toBe(true);
    expect(getAdrEntityRef(own)).toBe('component:default/service');

    const both = createEntity({
      'backstage.io/adr-location': 'docs/adrs',
      'backstage.io/adr-entity': 'system:default/platform',
    });
    expect(getAdrEntityRef(both)).toBe('component:default/service');

    const referenced = createEntity({
      'backstage.io/adr-entity': 'system:default/platform',
    });
    expect(isAdrAvailable(referenced)).toBe(true);
    expect(getAdrEntityRef(referenced)).toBe('system:default/platform');

    expect(
      getAdrEntityRef(
        createEntity({ 'backstage.io/adr-entity': 'platform' }, 'team'),
      ),
    ).toBe('component:team/platform');

    const none = createEntity({ 'backstage.io/adr-entity': ' ' });
    expect(isAdrAvailable(none)).toBe(false);
    expect(getAdrEntityRef(none)).toBeUndefined();

    expect(() =>
      getAdrEntityRef(
        createEntity({ 'backstage.io/adr-entity': 'component:default/' }),
      ),
    ).toThrow();
  });
});
