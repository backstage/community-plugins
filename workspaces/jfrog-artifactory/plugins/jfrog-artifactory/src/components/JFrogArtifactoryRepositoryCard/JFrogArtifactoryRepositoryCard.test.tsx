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
import { coreApis } from '@backstage/frontend-plugin-api';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen } from '@testing-library/react';

import { jfrogArtifactoryApiRef } from '../../api';
import { mockTags } from '../../__fixtures__/mockTags';
import { JFrogArtifactoryRepositoryCard } from './JFrogArtifactoryRepositoryCard';

describe('JFrogArtifactoryRepositoryCard', () => {
  const getTags = jest.fn();

  const renderCard = async () =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [jfrogArtifactoryApiRef, { getTags }],
          [coreApis.translation, mockApis.translation()],
        ]}
      >
        <JFrogArtifactoryRepositoryCard
          image="hello-world"
          target="artifactory"
          repoFilter="docker-local"
        />
      </TestApiProvider>,
    );

  beforeEach(() => {
    getTags.mockReset();
  });

  it('shows a progress indicator while tags are loading', async () => {
    getTags.mockReturnValue(new Promise(() => undefined));

    await renderCard();

    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
    expect(getTags).toHaveBeenCalledWith(
      'hello-world',
      'artifactory',
      'docker-local',
      'docker',
    );
  });

  it('renders the entity info card title, search field, and tag rows', async () => {
    getTags.mockResolvedValue(mockTags);

    await renderCard();

    expect(
      await screen.findByRole('heading', {
        name: 'JFrog Artifactory repository: hello-world',
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Filter')).toBeInTheDocument();
    expect(screen.getByText('4.1.1')).toBeInTheDocument();
    expect(screen.getByText('3.1.1')).toBeInTheDocument();
    expect(screen.getAllByText(/xyz-docker-local/).length).toBeGreaterThan(0);
  });

  it('renders empty content when there are no tags', async () => {
    getTags.mockResolvedValue({
      data: {
        versions: {
          edges: [],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
    });

    await renderCard();

    expect(
      await screen.findByText(/No data was added yet/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /learn how to add data/i }),
    ).toHaveAttribute(
      'href',
      'https://github.com/backstage/community-plugins/blob/main/workspaces/jfrog-artifactory/plugins/jfrog-artifactory/README.md',
    );
  });
});
