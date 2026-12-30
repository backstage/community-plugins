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

import {
  createFrontendModule,
  createTranslationResource,
} from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { multiSourceSecurityViewerTranslationRef } from './ref';

/**
 * Translation resources for the Multi Source Security Viewer plugin.
 * @public
 */
export const multiSourceSecurityViewerTranslations = createTranslationResource({
  ref: multiSourceSecurityViewerTranslationRef,
  translations: {
    de: () => import('./de'),
    es: () => import('./es'),
    fr: () => import('./fr'),
    it: () => import('./it'),
    ja: () => import('./ja'),
  },
});

export { multiSourceSecurityViewerTranslationRef };

/**
 * Translation module for the Multi Source Security Viewer plugin.
 * @public
 */
export const multiSourceSecurityViewerTranslationsModule = createFrontendModule(
  {
    pluginId: 'app',
    extensions: [
      TranslationBlueprint.make({
        name: 'multi-source-security-viewer-translations',
        params: {
          resource: multiSourceSecurityViewerTranslations,
        },
      }),
    ],
  },
);

export default multiSourceSecurityViewerTranslationsModule;
