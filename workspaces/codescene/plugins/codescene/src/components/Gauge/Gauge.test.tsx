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
import { act, screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import { Gauge, getProgressColor } from './Gauge';

describe('Gauge', () => {
  it('exposes its value and description to keyboard users', async () => {
    await renderInTestApp(
      <Gauge value={7.84} max={10} tooltipText="Average code health" />,
    );

    const gauge = screen.getByRole('img', { name: '7.8 out of 10' });
    expect(gauge).toHaveTextContent('7.8');
    act(() => gauge.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Average code health',
    );
  });

  it.each([
    [0, 'var(--bui-fg-negative)'],
    [3, 'var(--bui-fg-warning)'],
    [6, 'var(--bui-fg-positive)'],
    [NaN, '#ddd'],
  ])('uses the appropriate status color for %s out of 9', (value, color) => {
    expect(getProgressColor({ value, max: 9 })).toBe(color);
  });
});
