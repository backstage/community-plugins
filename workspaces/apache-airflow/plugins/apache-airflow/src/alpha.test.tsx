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

import { mockApis, renderTestApp } from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';
import plugin from './alpha';

function renderAirflow(dags: () => Promise<Response>) {
  const fetchApi = mockApis.fetch({
    baseImplementation: async input => {
      const url = new URL(String(input));
      const json = (data: unknown) => new Response(JSON.stringify(data));
      switch (url.pathname) {
        case '/api/proxy/airflow/health':
          return json({
            metadatabase: { status: 'healthy' },
            scheduler: { status: 'healthy' },
          });
        case '/api/proxy/airflow/version':
          return json({ version: '2.10.0' });
        case '/api/proxy/airflow/dags':
          return dags();
        case '/api/proxy/airflow/dags/daily_sales/dagRuns':
          return json({ dag_runs: [], total_entries: 0 });
        default:
          throw new Error(`Unexpected request: ${url.pathname}`);
      }
    },
  });
  renderTestApp({
    features: [plugin],
    initialRouteEntries: ['/apache-airflow'],
    config: {
      app: { title: 'Test App', baseUrl: 'http://localhost:3000' },
      backend: { baseUrl: 'http://localhost:7007' },
      apacheAirflow: { baseUrl: 'https://airflow.example.org' },
    },
    apis: [fetchApi],
  });
}

it('loads DAGs through the proxy and links to the configured Airflow instance', async () => {
  renderAirflow(
    async () =>
      new Response(
        JSON.stringify({ dags: [{ dag_id: 'daily_sales' }], total_entries: 1 }),
      ),
  );
  expect(await screen.findByText('daily_sales')).toBeInTheDocument();
  expect(
    screen.getAllByRole('heading', { name: /Apache Airflow/i }),
  ).toHaveLength(1);
  expect(screen.getByLabelText('details').closest('a')).toHaveAttribute(
    'href',
    'https://airflow.example.org/dag_details?dag_id=daily_sales',
  );
});

it('shows the proxy error when loading DAGs fails', async () => {
  renderAirflow(
    async () =>
      new Response(null, {
        status: 503,
        statusText: 'DAG service unavailable',
      }),
  );
  expect(
    await screen.findByText('DAG service unavailable'),
  ).toBeInTheDocument();
});
