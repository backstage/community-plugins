/*
 * Copyright 2025 The Backstage Authors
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
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { isTektonCIAvailable } from './utils/isTektonCIAvailable';
import { tektonTranslationRef } from './translations/ref';

const tektonReadPermissionsIfPredicate = {
  $all: [
    { permissions: { $contains: 'kubernetes.clusters.read#read' } },
    { permissions: { $contains: 'kubernetes.resources.read#read' } },
  ],
};

const tektonEntityContent = EntityContentBlueprint.make({
  name: 'tektonEntityContent',
  if: tektonReadPermissionsIfPredicate,
  params: {
    path: '/tekton',
    title: tektonTranslationRef('tab.title'),
    group: 'deployment',
    filter: isTektonCIAvailable,
    loader: () => import('./components/Router').then(m => <m.Router />),
  },
});

/**
 * The Tekton frontend plugin for the new frontend system.
 *
 * @public
 */
const tektonPlugin = createFrontendPlugin({
  pluginId: 'tekton',
  info: { packageJson: () => import('../package.json') },
  extensions: [tektonEntityContent],
});

export default tektonPlugin;
