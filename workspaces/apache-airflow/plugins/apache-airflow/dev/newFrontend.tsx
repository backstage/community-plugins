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

import { createApp } from '@backstage/frontend-defaults';
import './newFrontend.css';
import { createRoot } from 'react-dom/client';
import apacheAirflowPlugin from '../src/alpha';

if (window.location.pathname === '/') {
  window.history.replaceState(
    null,
    '',
    `/apache-airflow${window.location.search}`,
  );
}

// Use createApp because the Airflow proxy requires sign-in.
const app = createApp({ features: [apacheAirflowPlugin] });
createRoot(document.getElementById('root')!).render(app.createRoot());
