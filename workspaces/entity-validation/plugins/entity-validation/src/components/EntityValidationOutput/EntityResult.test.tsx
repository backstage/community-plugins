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
import { renderInTestApp } from '@backstage/test-utils';
import { List } from '@backstage/ui';
import { fireEvent, screen } from '@testing-library/react';
import { EntityResult } from './EntityResult';

const fooEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'foo' },
} as Entity;

const invalidItem = {
  type: 'valid' as const,
  entity: fooEntity,
  response: {
    valid: false as const,
    errors: [{ name: 'InputError', message: 'spec.owner is required' }],
  },
};

const renderResult = (item: typeof invalidItem | ValidItem) =>
  renderInTestApp(
    <List aria-label="validation results">
      <EntityResult id="result-0" item={item} />
    </List>,
  );

type ValidItem = {
  type: 'valid';
  entity: Entity;
  response: { valid: true };
};

describe('EntityResult', () => {
  it('shows validation errors for an entity without metadata', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
    } as unknown as Entity;

    await renderInTestApp(
      <List aria-label="validation results">
        <EntityResult
          id="result-0"
          isFirstError
          item={{
            type: 'valid',
            entity,
            response: {
              valid: false,
              errors: [
                {
                  name: 'InputError',
                  message: 'metadata is required',
                },
              ],
            },
          }}
        />
      </List>,
    );

    expect(await screen.findByText('metadata is required')).toBeInTheDocument();
  });

  it('toggles the validation errors when the row is clicked', async () => {
    await renderResult(invalidItem);

    const row = await screen.findByRole('row', { name: 'component:foo' });
    expect(
      screen.queryByText('spec.owner is required'),
    ).not.toBeInTheDocument();

    fireEvent.click(row);
    expect(
      await screen.findByText('spec.owner is required'),
    ).toBeInTheDocument();

    fireEvent.click(row);
    expect(
      screen.queryByText('spec.owner is required'),
    ).not.toBeInTheDocument();
  });

  it('labels the expand button with the entity name and toggles once', async () => {
    await renderResult(invalidItem);

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Expand validation errors for component:foo',
      }),
    );
    expect(
      await screen.findByText('spec.owner is required'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Collapse validation errors for component:foo',
      }),
    ).toBeInTheDocument();
  });

  it('has no expand action for a valid entity', async () => {
    await renderResult({
      type: 'valid',
      entity: fooEntity,
      response: { valid: true },
    });

    fireEvent.click(await screen.findByRole('row', { name: 'component:foo' }));
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
