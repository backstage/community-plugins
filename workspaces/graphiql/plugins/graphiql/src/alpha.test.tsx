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
import {
  GraphQLEndpoints,
  graphQlBrowseApiRef,
} from '@backstage-community/plugin-graphiql';
import graphiqlPlugin, { GraphiQLEndpointBlueprint } from './alpha';

describe('graphiqlPlugin', () => {
  it('attaches GraphiQL endpoint extensions to the browse API', async () => {
    const customEndpoint = GraphQLEndpoints.create({
      id: 'custom',
      title: 'Custom',
      url: 'https://example.com/graphql',
    });

    const { apis } = renderInTestApp(<div />, {
      features: [graphiqlPlugin],
      extensions: [
        GraphiQLEndpointBlueprint.make({
          params: { endpoint: customEndpoint },
        }),
      ],
      config: {
        app: {
          baseUrl: 'http://localhost:3000',
          extensions: [
            {
              'graphiql-endpoint:graphiql/gitlab': {
                config: { url: 'https://gitlab.example.com/api/graphql' },
              },
            },
          ],
        },
        backend: { baseUrl: 'http://localhost:7007' },
      },
    });

    const browseApi = apis.get(graphQlBrowseApiRef);
    if (!browseApi) {
      throw new Error('Expected graphQlBrowseApiRef to be registered');
    }
    const endpoints = await browseApi.getEndpoints();

    expect(endpoints.map(({ id, title }) => ({ id, title }))).toEqual([
      { id: 'gitlab', title: 'GitLab' },
      { id: 'custom', title: 'Custom' },
    ]);
  });
});
