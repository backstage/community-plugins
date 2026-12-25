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
import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import PullRequestCard from './PullRequestCard';

describe('<PullRequestCard />', () => {
  it('renders a pull request raised by a ghost user with null author', async () => {
    await renderInTestApp(
      <PullRequestCard
        title="Ghost user PR"
        createdAt="2026-01-01T00:00:00Z"
        author={null}
        url="https://github.com/org/repo/pull/1"
        reviews={[{ state: 'APPROVED', author: null }]}
        repositoryName="repo"
        repositoryIsArchived={false}
        isDraft={false}
      />,
    );

    expect(screen.getByText('Ghost user PR')).toBeInTheDocument();
    expect(screen.getByText('ghost')).toBeInTheDocument();
    expect(screen.getByText('repo')).toBeInTheDocument();
  });
});
