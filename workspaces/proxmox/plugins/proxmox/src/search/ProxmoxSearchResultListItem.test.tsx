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

import { renderInTestApp } from '@backstage/frontend-test-utils';
import { ProxmoxSearchDocument } from '@backstage-community/plugin-proxmox-common';
import { screen } from '@testing-library/react';
import { ProxmoxSearchResultListItem } from './ProxmoxSearchResultListItem';

const vm: ProxmoxSearchDocument = {
  title: 'web-01',
  text: 'Virtual machine 101 on node pve1 of Homelab (pve.example.com:8006). Status: running. Tags: web, prod. Pool: team-a.',
  location: '/proxmox/instances/pve.example.com%3A8006/guests/101',
  kind: 'vm',
  instance: 'pve.example.com:8006',
  instanceTitle: 'Homelab',
  node: 'pve1',
  vmid: 101,
  status: 'running',
  tags: ['web', 'prod'],
  pool: 'team-a',
  template: false,
};

describe('ProxmoxSearchResultListItem', () => {
  it('shows a guest with a link to its page, where it is, its status and its tags', async () => {
    await renderInTestApp(<ProxmoxSearchResultListItem result={vm} />);

    expect(await screen.findByRole('link', { name: 'web-01' })).toHaveAttribute(
      'href',
      '/proxmox/instances/pve.example.com%3A8006/guests/101',
    );
    expect(
      screen.getByText(
        'Virtual machine 101 · node pve1 · Homelab · pool team-a',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('running')).toBeInTheDocument();
    expect(screen.getByText('#web')).toBeInTheDocument();
    expect(screen.getByText('#prod')).toBeInTheDocument();
    // The sentence is for the search engine; it is shown only when it matched.
    expect(screen.queryByText(/Status: running/)).not.toBeInTheDocument();
  });

  it('highlights what the search engine matched', async () => {
    await renderInTestApp(
      <ProxmoxSearchResultListItem
        result={vm}
        highlight={{
          preTag: '<em>',
          postTag: '</em>',
          fields: {
            title: '<em>web</em>-01',
            text: 'Tags: <em>web</em>, prod.',
          },
        }}
      />,
    );

    const link = await screen.findByRole('link');
    expect(link).toHaveTextContent('web-01');
    expect(link.querySelector('mark')).toHaveTextContent('web');
    expect(screen.getByText(/, prod\./)).toBeInTheDocument();
    expect(screen.getAllByText('web', { selector: 'mark' })).toHaveLength(2);
  });

  it('describes containers, templates, nodes and instances as what they are', async () => {
    const cases: Array<[Partial<ProxmoxSearchDocument>, string]> = [
      [
        { title: 'cache-01', kind: 'container', vmid: 201, pool: undefined },
        'Container 201 · node pve1 · Homelab',
      ],
      [
        { title: 'debian-12', vmid: 900, template: true, pool: undefined },
        'Virtual machine template 900 · node pve1 · Homelab',
      ],
      [
        { title: 'pve1', kind: 'node', vmid: undefined, status: 'online' },
        'Node of Homelab',
      ],
      [
        { title: 'Homelab', kind: 'instance', status: undefined },
        'Proxmox VE instance pve.example.com:8006',
      ],
    ];
    await renderInTestApp(
      <>
        {cases.map(([document]) => (
          <ProxmoxSearchResultListItem
            key={document.title}
            result={{ ...vm, tags: [], ...document }}
          />
        ))}
        {/* While the search page has nothing to show for a row. */}
        <ProxmoxSearchResultListItem />
      </>,
    );

    for (const [document, description] of cases) {
      expect(
        await screen.findByRole('link', { name: document.title }),
      ).toBeInTheDocument();
      expect(screen.getByText(description)).toBeInTheDocument();
    }
    expect(screen.getAllByRole('link')).toHaveLength(cases.length);
    expect(screen.getByText('online')).toBeInTheDocument();
  });
});
