/*
 * Copyright 2023 The Backstage Authors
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
  createExtensionTester,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';
import { techRadarPage } from './alpha';
import { techRadarApiRef } from './api';
import { DefaultTechRadarApi } from './defaultApi';

describe('TechRadarPage', () => {
  const discoveryApi = {
    getBaseUrl: jest.fn().mockResolvedValue('https://example.com'),
  };
  const fetchApi = {
    fetch: jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([]),
    }),
  };
  const identityApi = {
    getProfileInfo: jest.fn(),
    getBackstageIdentity: jest.fn(),
    async getCredentials() {
      return { token: 'fake-jwt-token' };
    },
    signOut: jest.fn(),
  };
  beforeAll(() => {
    Object.defineProperty(window.SVGElement.prototype, 'getBBox', {
      value: () => ({ width: 100, height: 100 }),
      configurable: true,
    });
  });

  const renderPage = () =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [
            techRadarApiRef,
            new DefaultTechRadarApi({ discoveryApi, fetchApi, identityApi }),
          ] as const,
        ]}
      >
        {createExtensionTester(techRadarPage).reactElement()}
      </TestApiProvider>,
    );

  it('renders without exploding', async () => {
    renderPage();

    await expect(
      screen.findByText('Company Radar', undefined, { timeout: 15000 }),
    ).resolves.toBeInTheDocument();

    // The plugin doesn't render a second page header with its own title
    expect(screen.queryAllByText('Tech Radar').length).toBeLessThanOrEqual(1);
  });

  it('gives every button an accessible name', async () => {
    renderPage();

    await expect(
      screen.findByText('adopt', undefined, { timeout: 15000 }),
    ).resolves.toBeInTheDocument();

    const buttons = screen.getAllByRole('button', { hidden: true });
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button).toHaveAccessibleName();
    }
  });

  it('never skips a heading level', async () => {
    renderPage();

    await expect(
      screen.findByText('adopt', undefined, { timeout: 15000 }),
    ).resolves.toBeInTheDocument();

    const levels = screen
      .getAllByRole('heading', { hidden: true })
      .map(heading => Number(heading.tagName.slice(1)));
    expect(levels.length).toBeGreaterThan(1);
    const skips = levels
      .slice(1)
      .map((level, i) => `h${levels[i]} -> h${level}`)
      .filter((_, i) => levels[i + 1] > levels[i] + 1);
    expect(skips).toEqual([]);
  });
});
