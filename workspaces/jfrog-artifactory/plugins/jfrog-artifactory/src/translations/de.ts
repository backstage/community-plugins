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

import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { jfrogArtifactoryTranslationRef } from './ref';

/**
 * de translation for plugin.jfrog-artifactory.
 * @public
 */
const jfrogArtifactoryTranslationDe = createTranslationMessages({
  ref: jfrogArtifactoryTranslationRef,
  full: true,
  messages: {
    'tab.title': 'JFrog Artifactory',
    'table.title': 'JFrog Artifactory-Repository: {{image}}',
    'table.searchPlaceholder': 'Filter',
    'table.pagination.showResults': '{{total}} Ergebnisse anzeigen',
    'table.pagination.rangeLabel': '{{start}} bis {{end}} von {{total}}',
    'table.columns.version': 'Version',
    'table.columns.repositories': 'Repositorys',
    'table.columns.manifest': 'Manifest',
    'table.columns.modified': 'Geändert',
    'table.columns.size': 'Größe',
    'table.emptyContent.message': 'Es wurden noch keine Daten hinzugefügt,',
    'table.emptyContent.learnMore': 'erfahren Sie, wie man Daten hinzufügt.',
    'manifest.sha256': 'sha256',
  },
});

export default jfrogArtifactoryTranslationDe;
