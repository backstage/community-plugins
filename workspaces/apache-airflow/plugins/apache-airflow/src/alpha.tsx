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
  ApiBlueprint,
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import AccountTreeIcon from '@material-ui/icons/AccountTree';
import { apacheAirflowApiFactory } from './apiFactory';
import { rootRouteRef } from './routes';

const api = ApiBlueprint.make({
  params: define => define(apacheAirflowApiFactory),
});

const page = PageBlueprint.make({
  params: {
    path: '/apache-airflow',
    routeRef: rootRouteRef,
    noHeader: true,
    loader: () => import('./components/HomePage').then(m => <m.HomePage />),
  },
});

/**
 * Apache Airflow for the new frontend system.
 *
 * @packageDocumentation
 */

/**
 * Registers the DAG page and Airflow API in the new frontend system.
 *
 * @alpha
 */
export default createFrontendPlugin({
  pluginId: 'apache-airflow',
  title: 'Apache Airflow',
  icon: <AccountTreeIcon fontSize="inherit" />,
  info: { packageJson: () => import('../package.json') },
  routes: { root: rootRouteRef },
  extensions: [api, page],
});
