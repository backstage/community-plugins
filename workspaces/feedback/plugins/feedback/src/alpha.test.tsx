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

import { stringifyEntityRef } from '@backstage/catalog-model';
import { mockApis, renderTestApp } from '@backstage/frontend-test-utils';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import feedbackPlugin from './alpha';
import { mockEntity, mockFeedback } from './mocks';

jest.setTimeout(15000);

const routeLoadTimeout = { timeout: 5000 };

const entity = {
  ...mockEntity,
  metadata: {
    ...mockEntity.metadata,
    annotations: { 'feedback/type': 'MAIL' },
  },
};

function renderFeedbackApp(path: string) {
  return renderTestApp({
    features: [catalogPlugin, feedbackPlugin],
    initialRouteEntries: [path],
    config: {
      app: { title: 'Test App', baseUrl: 'http://localhost:3000' },
      backend: { baseUrl: 'http://localhost:7007' },
      feedback: { baseEntityRef: stringifyEntityRef(entity) },
    },
    apis: [
      catalogApiMock({ entities: [entity] }),
      mockApis.toast(),
      mockApis.fetch({
        baseImplementation: jest.fn().mockResolvedValue({
          json: async () => ({
            data: [mockFeedback],
            count: 1,
            currentPage: 1,
            pageSize: 5,
          }),
        }),
      }),
    ],
  });
}

describe('feedback on the new frontend system', () => {
  it('renders the feedback page and global feedback button', async () => {
    renderFeedbackApp('/feedback');

    expect(
      await screen.findByText('on Test App', {}, routeLoadTimeout),
    ).toBeInTheDocument();
    expect(await screen.findByText(mockFeedback.summary)).toBeInTheDocument();
    const button = await screen.findByRole('button', { name: 'Feedback' });
    await userEvent.setup().click(button);
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      `Feedback for ${entity.metadata.name}`,
    );
  });

  it('renders the catalog tab for an entity configured for email feedback', async () => {
    renderFeedbackApp(
      `/catalog/default/component/${entity.metadata.name}/feedback`,
    );

    expect(
      await screen.findByText('Submit Feedback', {}, routeLoadTimeout),
    ).toBeInTheDocument();
    expect(await screen.findByText(mockFeedback.summary)).toBeInTheDocument();
  });
});
