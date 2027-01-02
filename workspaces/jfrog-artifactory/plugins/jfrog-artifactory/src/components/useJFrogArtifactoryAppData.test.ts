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

import { useJFrogArtifactoryAppData } from './useJFrogArtifactoryAppData';

describe('useJFrogArtifactoryAppData', () => {
  it('returns image name, target proxy, and repo filter from annotations', () => {
    const entity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'example',
        annotations: {
          'jfrog-artifactory/image-name': 'hello-world',
          'jfrog-artifactory/target-proxy': 'artifactory',
          'jfrog-artifactory/repo-filter': 'docker-local',
        },
      },
    };

    expect(useJFrogArtifactoryAppData({ entity })).toEqual({
      imageName: 'hello-world',
      targetProxy: 'artifactory',
      repoFilter: 'docker-local',
      artifactType: 'docker',
    });
  });

  it('returns undefined optional annotations when they are not set', () => {
    const entity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'example',
        annotations: {
          'jfrog-artifactory/image-name': 'hello-world',
        },
      },
    };

    expect(useJFrogArtifactoryAppData({ entity })).toEqual({
      imageName: 'hello-world',
      targetProxy: undefined,
      repoFilter: undefined,
      artifactType: 'docker',
    });
  });

  it('rejects unsupported package types', () => {
    const entity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'example',
        annotations: {
          'jfrog-artifactory/image-name': 'example',
          'jfrog-artifactory/artifact-type': 'unknown',
        },
      },
    };
    expect(() => useJFrogArtifactoryAppData({ entity })).toThrow(
      'Unsupported artifact type: unknown',
    );
  });

  it('throws when the image-name annotation is missing', () => {
    const entity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'example',
      },
    };

    expect(() => useJFrogArtifactoryAppData({ entity })).toThrow(
      "'JFrog Artifactory' annotations are missing",
    );
  });
});
