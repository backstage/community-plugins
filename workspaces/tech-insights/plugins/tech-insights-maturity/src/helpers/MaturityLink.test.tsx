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
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import { MaturityLink } from './MaturityLink';

const makeEntity = (kind: string, name = 'my-entity'): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind,
  metadata: { namespace: 'default', name },
});

describe('MaturityLink', () => {
  it.each(['System', 'Domain', 'Group'])(
    'links %s entities to /maturity-summary',
    async kind => {
      await renderInTestApp(
        <MaturityLink entity={makeEntity(kind)}>Rank</MaturityLink>,
        {
          mountedRoutes: {
            '/catalog/:namespace/:kind/:name': entityRouteRef,
          },
        },
      );

      expect(screen.getByRole('link', { name: 'Rank' })).toHaveAttribute(
        'href',
        `/catalog/default/${kind.toLowerCase()}/my-entity/maturity-summary`,
      );
    },
  );

  it('links Component entities to /maturity', async () => {
    await renderInTestApp(
      <MaturityLink entity={makeEntity('Component')}>Rank</MaturityLink>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(screen.getByRole('link', { name: 'Rank' })).toHaveAttribute(
      'href',
      '/catalog/default/component/my-entity/maturity',
    );
  });

  it('supports string entity refs', async () => {
    await renderInTestApp(
      <MaturityLink entity="system:default/parent">Rank</MaturityLink>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(screen.getByRole('link', { name: 'Rank' })).toHaveAttribute(
      'href',
      '/catalog/default/system/parent/maturity-summary',
    );
  });
});
