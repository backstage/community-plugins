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
import { coreApis } from '@backstage/frontend-plugin-api';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { screen } from '@testing-library/react';

import { jfrogArtifactoryApiRef } from '../../api';
import { mockTags } from '../../__fixtures__/mockTags';
import { JFrogArtifactoryEntityTab } from './JFrogArtifactoryEntityTab';

describe('JFrogArtifactoryEntityTab', () => {
  const getTags = jest.fn();

  const entity: Entity = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'hello-world',
      annotations: {
        'jfrog-artifactory/image-name': 'hello-world',
        'jfrog-artifactory/target-proxy': 'artifactory',
        'jfrog-artifactory/repo-filter': 'docker-local',
      },
    },
  };

  beforeEach(() => {
    getTags.mockReset();
    getTags.mockResolvedValue(mockTags);
  });

  it('passes entity annotations through to the repository card', async () => {
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [jfrogArtifactoryApiRef, { getTags }],
          [coreApis.translation, mockApis.translation()],
        ]}
      >
        <EntityProvider entity={entity}>
          <JFrogArtifactoryEntityTab />
        </EntityProvider>
      </TestApiProvider>,
    );

    expect(
      await screen.findByRole('heading', {
        name: 'JFrog Artifactory repository: hello-world',
      }),
    ).toBeInTheDocument();
    expect(getTags).toHaveBeenCalledWith(
      'hello-world',
      'artifactory',
      'docker-local',
    );
    expect(screen.getByText('4.1.1')).toBeInTheDocument();
  });

  it('throws when the entity is missing the image-name annotation', async () => {
    const missingAnnotationEntity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'hello-world',
      },
    };

    await expect(
      renderInTestApp(
        <TestApiProvider
          apis={[
            [jfrogArtifactoryApiRef, { getTags }],
            [coreApis.translation, mockApis.translation()],
          ]}
        >
          <EntityProvider entity={missingAnnotationEntity}>
            <JFrogArtifactoryEntityTab />
          </EntityProvider>
        </TestApiProvider>,
      ),
    ).rejects.toThrow("'JFrog Artifactory' annotations are missing");
  });
});
