/*
 * Copyright 2020 The Backstage Authors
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
import { fireEvent, screen, within } from '@testing-library/react';
import { ConsumerGroupOffsets } from './ConsumerGroupOffsets';
import * as data from './__fixtures__/consumer-group-offsets.json';
import { ConsumerGroupOffsetsResponse } from '../../api/types';

const consumerGroupOffsets = data as ConsumerGroupOffsetsResponse;

describe('ConsumerGroupOffsets', () => {
  it('should render consumer group table', async () => {
    const rendered = await renderInTestApp(
      <ConsumerGroupOffsets
        consumerGroup={consumerGroupOffsets.consumerId}
        clusterId="prod"
        topics={consumerGroupOffsets.offsets}
        loading={false}
        retry={() => {}}
      />,
    );

    expect(rendered.getByText(/consumer/)).toBeInTheDocument();
    expect(rendered.getByText('topic1')).toBeInTheDocument();
    expect(rendered.getByText('topic2')).toBeInTheDocument();

    const lag = (
      +data.offsets[1].topicOffset - +data.offsets[1].groupOffset
    ).toString();
    expect(rendered.getByText(lag)).toBeInTheDocument();
  });

  describe('with several topics', () => {
    const topics = [
      {
        topic: 'payments',
        partitionId: 0,
        topicOffset: '900',
        groupOffset: '890',
      },
      {
        topic: 'orders',
        partitionId: 10,
        topicOffset: '1000',
        groupOffset: '999',
      },
      { topic: 'orders', partitionId: 2, topicOffset: '85', groupOffset: '0' },
    ];

    const getColumn = (index: number) =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map(row => {
          const cells = [
            ...within(row).getAllByRole('rowheader'),
            ...within(row).getAllByRole('gridcell'),
          ];
          return cells[index].textContent;
        });

    it('should sort offsets, partitions and lag as numbers', async () => {
      await renderInTestApp(
        <ConsumerGroupOffsets
          consumerGroup="consumer"
          clusterId="prod"
          topics={topics}
          loading={false}
          retry={() => {}}
        />,
      );

      const sortBy = (name: string) =>
        fireEvent.click(screen.getByRole('columnheader', { name }));

      sortBy('Lag');
      expect(getColumn(4)).toEqual(['1', '10', '85']);
      sortBy('Lag');
      expect(getColumn(4)).toEqual(['85', '10', '1']);

      sortBy('Topic Offset');
      expect(getColumn(2)).toEqual(['85', '900', '1000']);

      sortBy('Partition');
      expect(getColumn(1)).toEqual(['0', '2', '10']);
    });

    it('should search, refresh and link to the dashboard', async () => {
      const retry = jest.fn();
      await renderInTestApp(
        <ConsumerGroupOffsets
          consumerGroup="consumer"
          clusterId="prod"
          dashboardUrl="https://example.com/dashboard"
          topics={topics}
          loading={false}
          retry={retry}
        />,
      );

      expect(screen.getByRole('link', { name: /prod/ })).toHaveAttribute(
        'href',
        'https://example.com/dashboard',
      );

      const search = screen.getByRole('searchbox', {
        name: 'Search topics for consumer (prod)',
      });
      fireEvent.change(search, { target: { value: 'ORDERS' } });
      expect(getColumn(0)).toEqual(['orders', 'orders']);
      fireEvent.change(search, { target: { value: 'unknown' } });
      expect(await screen.findByText('No topics found.')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Refresh Data' }));
      expect(retry).toHaveBeenCalledTimes(1);
    });
  });
});
