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
import { acrTranslationRef } from './ref';

/**
 * Italian translation for plugin.acr.
 * @public
 */
const acrTranslationIt = createTranslationMessages({
  ref: acrTranslationRef,
  full: true,
  messages: {
    'tab.title': 'Immagini ACR',
    'page.title': 'Repository di Azure Container Registry: {{image}}',
    'table.searchPlaceholder': 'Filtro',
    'table.labelRowsSelect': 'Righe',
    'table.columns.tag': 'Tag',
    'table.columns.created': 'Creato',
    'table.columns.lastModified': 'Ultimo aggiornamento',
    'table.columns.manifest': 'Manifesto',
  },
});

export default acrTranslationIt;
