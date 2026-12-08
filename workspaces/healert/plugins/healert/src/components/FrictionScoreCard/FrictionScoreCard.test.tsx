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
import { fireEvent, render, screen } from '@testing-library/react';
import { TestApiProvider } from '@backstage/test-utils';
import { FrictionScoreCard } from './FrictionScoreCard';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { healertApiRef } from '../../api/HealertClient';

// Suppress jsdom @layer CSS parsing errors from @backstage/ui
beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation(msg => {
    if (
      typeof msg === 'string' &&
      msg.includes('Could not parse CSS stylesheet')
    )
      return;
    // eslint-disable-next-line no-console
    console.warn(msg);
  });
});

const mockEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'test-service', namespace: 'default' },
  spec: { type: 'service', lifecycle: 'production', owner: 'team' },
};

const mockHealertApi = {
  getFrictionData: jest.fn().mockResolvedValue({
    entityRef: 'component:default/test-service',
    frictionScore: {
      score: 0,
      severity: 'low',
      bypassCount: 0,
      overheadHoursPerEngineer: 0,
      topFrictionWorkflow: null,
      calculatedAt: new Date().toISOString(),
    },
    recentEvents: [],
    sources: { kubernetesAuditLog: true, github: false, jira: false },
  }),
};

// 12 events so the table spans two pages: 8 in the top workflow (`deploy`),
// 7 of those by the top actor (`alice`)
const eventsApi = {
  getFrictionData: jest.fn().mockResolvedValue({
    entityRef: 'component:default/test-service',
    frictionScore: {
      score: 65,
      severity: 'high',
      bypassCount: 12,
      overheadHoursPerEngineer: 1.6,
      topFrictionWorkflow: 'deploy',
      calculatedAt: new Date().toISOString(),
    },
    recentEvents: Array.from({ length: 12 }, (_, i) => ({
      timestamp: new Date(Date.now() - (i + 1) * 60000).toISOString(),
      actor: i < 7 ? 'alice@example.com' : 'bob@example.com',
      type: 'kubectl-exec',
      description: `Event ${i + 1}`,
      workflow: i < 8 ? 'deploy' : 'ci',
    })),
    sources: { kubernetesAuditLog: true, github: false, jira: false },
  }),
};

describe('FrictionScoreCard', () => {
  it('filters events from the keyboard and resets pagination', async () => {
    render(
      <TestApiProvider apis={[[healertApiRef, eventsApi]]}>
        <EntityProvider entity={mockEntity}>
          <FrictionScoreCard />
        </EntityProvider>
      </TestApiProvider>,
    );

    expect(await screen.findByText('1-10 of 12')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(screen.getByText('11-12 of 12')).toBeTruthy();

    // Enter on Top Workflow filters to that workflow and goes back to page 1
    const workflow = screen.getByRole('button', { name: /Top Workflow/ });
    fireEvent.keyDown(workflow, { key: 'Enter' });
    expect(screen.getByText('Showing 8 of 12 events')).toBeTruthy();
    expect(screen.getByText('1-8 of 8')).toBeTruthy();

    // Space toggles the same filter off
    fireEvent.keyDown(workflow, { key: ' ' });
    expect(screen.queryByText(/^Showing/)).toBeNull();
    expect(screen.getByText('1-10 of 12')).toBeTruthy();

    // Space on Top Actor filters to that actor
    fireEvent.keyDown(screen.getByRole('button', { name: /Top Actor/ }), {
      key: ' ',
    });
    expect(screen.getByText('Showing 7 of 12 events')).toBeTruthy();

    // Enter on "clear all filters" removes every filter
    fireEvent.keyDown(
      screen.getByRole('button', { name: /clear all filters/ }),
      { key: 'Enter' },
    );
    expect(screen.queryByText(/^Showing/)).toBeNull();
    expect(screen.getByText('1-10 of 12')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: /clear all filters/ }),
    ).toBeNull();
  });

  it('renders without crashing', () => {
    render(
      <TestApiProvider apis={[[healertApiRef, mockHealertApi]]}>
        <EntityProvider entity={mockEntity}>
          <FrictionScoreCard />
        </EntityProvider>
      </TestApiProvider>,
    );
    expect(document.body).toBeTruthy();
  });
});
