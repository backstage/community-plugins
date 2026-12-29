/*
 * Copyright 2023 The Backstage Authors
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

import {
  ApiBlueprint,
  discoveryApiRef,
  fetchApiRef,
  createFrontendPlugin,
} from '@backstage/frontend-plugin-api';
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { AdrDocument } from '@backstage-community/plugin-adr-common';
import { isAdrAvailable } from './adrEntity';
import { z } from 'zod/v4';
import { rootRouteRef } from './routes';
import { adrApiRef, AdrClient } from './api';
import { adrTranslationRef } from './translations';

export * from './translations';

function isAdrDocument(result: any): result is AdrDocument {
  return Boolean(result?.entityRef);
}

/** @alpha */
export const adrSearchResultListItemExtension =
  SearchResultListItemBlueprint.makeWithOverrides({
    configSchema: {
      lineClamp: z.number().default(5),
    },
    factory(originalFactory, { config }) {
      return originalFactory({
        predicate: result => result.type === 'adr',
        component: async () => {
          const { AdrSearchResultListItem } = await import(
            './search/AdrSearchResultListItem'
          );

          return ({ result, ...rest }) =>
            isAdrDocument(result) ? (
              <AdrSearchResultListItem {...rest} {...config} result={result} />
            ) : null;
        },
      });
    },
  });

/** @alpha */
export const adrEntityContentExtension = EntityContentBlueprint.make({
  params: {
    path: '/adrs',
    title: adrTranslationRef('tab.title'),
    filter: isAdrAvailable,
    routeRef: rootRouteRef,
    loader: async () => {
      const { EntityAdrContent } = await import(
        './components/EntityAdrContent'
      );
      return <EntityAdrContent />;
    },
  },
});

/** @alpha */
export const adrApiExtension = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: adrApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory({ discoveryApi, fetchApi }) {
        return new AdrClient({ discoveryApi, fetchApi });
      },
    }),
});

/** @alpha */
export default createFrontendPlugin({
  pluginId: 'adr',
  extensions: [
    adrSearchResultListItemExtension,
    adrEntityContentExtension,
    adrApiExtension,
  ],
});
