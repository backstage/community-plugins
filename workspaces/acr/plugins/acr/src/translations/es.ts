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
 * es translation for plugin.acr.
 * @public
 */
const acrTranslationEs = createTranslationMessages({
  ref: acrTranslationRef,
  full: true,
  messages: {
    'tab.title': 'Imágenes de ACR',
    'page.title': 'Repositorio de Azure Container Registry: {{image}}',
    'table.searchPlaceholder': 'Filtrar',
    'table.labelRowsSelect': 'Filas',
    'table.columns.tag': 'Etiqueta',
    'table.columns.created': 'Creadas',
    'table.columns.lastModified': 'Última modificación',
    'table.columns.manifest': 'Manifiesto',
  },
});

export default acrTranslationEs;
