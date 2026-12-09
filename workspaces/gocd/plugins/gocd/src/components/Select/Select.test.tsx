/*
 * Copyright 2022 The Backstage Authors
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

import { renderInTestApp } from '@backstage/test-utils';
import { Item, SelectComponent } from './Select';
import userEvent from '@testing-library/user-event';

describe('Select', () => {
  const testLabel = 'Date Select';
  const testItems: Item[] = [
    { label: 'Last month', value: 'lastMonth' },
    { label: 'All', value: 'all' },
  ];

  const user = userEvent.setup();

  it('should render', async () => {
    const rendered = await renderInTestApp(
      <SelectComponent
        value="lastMonth"
        items={testItems}
        label={testLabel}
        onChange={() => undefined}
      />,
    );
    expect(rendered.getByText(testLabel)).toBeInTheDocument();
  });

  describe("when the user hasn't clicked on it", () => {
    it('should only show the current item and no option list', async () => {
      const rendered = await renderInTestApp(
        <SelectComponent
          value="lastMonth"
          items={testItems}
          label={testLabel}
          onChange={() => undefined}
        />,
      );
      expect(rendered.getByRole('button')).toHaveTextContent(
        testItems[0].label,
      );
      expect(rendered.queryByRole('option')).toBeNull();
    });
  });

  describe('when the user clicked on it', () => {
    it('should render all the items and report the selection', async () => {
      const onChange = jest.fn();
      const rendered = await renderInTestApp(
        <SelectComponent
          value="lastMonth"
          items={testItems}
          label={testLabel}
          onChange={onChange}
        />,
      );
      await user.click(rendered.getByRole('button'));

      expect(await rendered.findAllByRole('option')).toHaveLength(2);

      await user.click(rendered.getByRole('option', { name: 'All' }));
      expect(onChange).toHaveBeenCalledWith('all');
    });
  });
});
