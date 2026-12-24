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
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { renderInTestApp } from '@backstage/test-utils';
import { GoCdBuildsTable } from './GoCdBuildsTable';

const entity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'mock',
    annotations: {
      'backstage.io/source-location':
        'url:https://github.com/acme/mock/tree/main/',
    },
  },
};

const renderTable = (props: Partial<Parameters<typeof GoCdBuildsTable>[0]>) =>
  renderInTestApp(
    <EntityProvider entity={entity}>
      <GoCdBuildsTable
        goCdBaseUrl="https://gocd.example.com"
        pipelineHistory={undefined}
        loading={false}
        error={undefined}
        {...props}
      />
    </EntityProvider>,
  );

describe('GoCdBuildsTable', () => {
  it('shows the error message when loading failed', async () => {
    const rendered = await renderTable({ error: new Error('boom') });

    expect(await rendered.findByText('boom')).toBeInTheDocument();
    expect(rendered.queryByText('GoCD builds')).toBeNull();
  });

  it('renders builds with links to GoCD and the source commit', async () => {
    const rendered = await renderTable({
      pipelineHistory: {
        _links: { next: { href: '' } },
        pipelines: [
          {
            name: 'my-pipeline',
            counter: 7,
            label: 'abc1234',
            scheduled_date: 1700000000000,
            stages: [{ name: 'build', status: 'Passed', jobs: [] }],
            build_cause: {
              material_revisions: [
                {
                  modifications: [
                    {
                      revision: 'abc1234',
                      comment: 'Fix it',
                      user_name: 'Ann',
                    },
                  ],
                },
              ],
            },
          },
        ],
      } as any,
    });

    expect(await rendered.findByText('GoCD builds')).toBeInTheDocument();
    expect(rendered.getByRole('link', { name: '7' })).toHaveAttribute(
      'href',
      'https://gocd.example.com/go/pipelines/value_stream_map/my-pipeline/7',
    );
    expect(rendered.getByRole('link', { name: /abc1234/ })).toHaveAttribute(
      'href',
      'https://github.com/acme/mock/commit/abc1234',
    );
  });
});
