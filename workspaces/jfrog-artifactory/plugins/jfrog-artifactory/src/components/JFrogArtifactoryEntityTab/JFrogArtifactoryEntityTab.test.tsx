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
import { mockHelmTags } from '../../__fixtures__/mockHelmTags';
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

  const renderTab = async (component: Entity) => {
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [jfrogArtifactoryApiRef, { getTags }],
          [coreApis.translation, mockApis.translation()],
        ]}
      >
        <EntityProvider entity={component}>
          <JFrogArtifactoryEntityTab />
        </EntityProvider>
      </TestApiProvider>,
    );
  };

  it('passes entity annotations through to the repository card', async () => {
    await renderTab(entity);
    expect(
      await screen.findByRole('heading', {
        name: 'JFrog Artifactory repository: hello-world',
      }),
    ).toBeInTheDocument();
    expect(getTags).toHaveBeenCalledWith(
      'hello-world',
      'artifactory',
      'docker-local',
      'docker',
    );
    expect(screen.getByText('4.1.1')).toBeInTheDocument();
    expect(screen.getByText('Manifest')).toBeInTheDocument();
  });

  it('shows Helm chart versions without the Docker manifest', async () => {
    getTags.mockResolvedValue(mockHelmTags);
    await renderTab({
      ...entity,
      metadata: {
        name: 'backstage-chart',
        annotations: {
          'jfrog-artifactory/image-name': 'backstage-chart',
          'jfrog-artifactory/artifact-type': 'helm',
        },
      },
    });

    expect(await screen.findByText('2.1.0')).toBeInTheDocument();
    expect(screen.getByText('2.0.0')).toBeInTheDocument();
    expect(screen.getAllByText(/helm-local/)).toHaveLength(2);
    expect(screen.queryByText('Manifest')).not.toBeInTheDocument();
    expect(getTags).toHaveBeenCalledWith(
      'backstage-chart',
      undefined,
      undefined,
      'helm',
    );
  });

  it('throws when the entity is missing the image-name annotation', async () => {
    const missingAnnotationEntity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'hello-world',
      },
    };

    await expect(renderTab(missingAnnotationEntity)).rejects.toThrow(
      "'JFrog Artifactory' annotations are missing",
    );
  });
});
