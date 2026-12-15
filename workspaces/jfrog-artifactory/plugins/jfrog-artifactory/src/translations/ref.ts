/*
 * Copyright 2024 The Backstage Authors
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
import { createTranslationRef } from '@backstage/frontend-plugin-api';

// Note: Export messages separately for testing
export const jfrogArtifactoryMessages = {
  tab: {
    title: 'JFrog Artifactory',
  },
  table: {
    title: 'JFrog Artifactory repository: {{image}}',
    searchPlaceholder: 'Filter',
    pagination: {
      showResults: 'Show {{total}} results',
      rangeLabel: '{{start}} - {{end}} of {{total}}',
    },
    columns: {
      version: 'Version',
      repositories: 'Repositories',
      manifest: 'Manifest',
      modified: 'Modified',
      size: 'Size',
    },
    emptyContent: {
      message: 'No data was added yet,',
      learnMore: 'learn how to add data.',
    },
  },
  manifest: {
    sha256: 'sha256',
  },
} as const;

/**
 * Translation reference for the JFrog Artifactory plugin.
 * @alpha
 */
export const jfrogArtifactoryTranslationRef = createTranslationRef({
  id: 'plugin.jfrog-artifactory',
  messages: jfrogArtifactoryMessages,
});
