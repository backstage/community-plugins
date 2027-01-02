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

import { act, fireEvent, screen, within } from '@testing-library/react';
import {
  renderInTestApp,
  TestApiProvider,
} from '@backstage/frontend-test-utils';
import { coreApis } from '@backstage/frontend-plugin-api';
import { MovedState } from '@backstage-community/plugin-tech-radar-common';
import { techRadarApiRef } from './api';
import { TechRadarPage } from './components/TechRadarPage';
import { keyTranslationApi } from './__testUtils__/renderWithTranslations';

const radar = {
  quadrants: ['1', '2', '3', '4'].map(id => ({
    id,
    name: `data quadrant ${id}`,
  })),
  rings: [
    { id: 'adopt', name: 'data adopt', color: '#93c47d' },
    { id: 'hold', name: 'data hold', color: '#efafa9' },
  ],
  entries: [
    {
      id: 'typescript',
      key: 'typescript',
      title: 'data typescript',
      description: 'data description',
      url: 'https://example.com',
      quadrant: '1',
      timeline: [
        {
          moved: MovedState.Up,
          ringId: 'adopt',
          date: new Date(2024, 0, 5),
          description: 'data snapshot',
        },
      ],
    },
  ],
};

/** All visible texts, placeholders and labels that aren't radar data. */
const pluginTexts = (root: HTMLElement) => {
  const texts: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (!walker.currentNode.parentElement?.closest('style, script')) {
      texts.push(walker.currentNode.textContent ?? '');
    }
  }
  for (const attribute of ['aria-label', 'placeholder', 'title']) {
    root
      .querySelectorAll(`[${attribute}]`)
      .forEach(element => texts.push(element.getAttribute(attribute) ?? ''));
  }
  return texts
    .map(text => text.trim())
    .filter(text => text && !/^data |^\d{4}-\d{2}-\d{2}$/.test(text));
};

// Labels that Backstage UI and React Aria add to their own buttons
const libraryTexts = ['Clear search', 'Close', 'Dismiss', 'Suggestions'];

const untranslated = (root: HTMLElement) =>
  pluginTexts(root).filter(
    text => !/^\[.+\]$/.test(text) && !libraryTexts.includes(text),
  );

describe('techRadarTranslationRef', () => {
  beforeAll(() => {
    window.HTMLElement.prototype.scrollIntoView = jest.fn();
  });

  const renderPage = async () => {
    renderInTestApp(
      <TestApiProvider
        apis={[
          [techRadarApiRef, { load: async () => radar }],
          [coreApis.translation, keyTranslationApi],
        ]}
      >
        <div data-testid="page">
          <TechRadarPage />
        </div>
      </TestApiProvider>,
    );
    await screen.findByRole('button', {
      name: /^data typescript/,
      expanded: false,
    });
    return screen.getByTestId('page');
  };

  it('provides all texts on the page', async () => {
    const page = await renderPage();

    expect(pluginTexts(page)).toEqual(
      expect.arrayContaining([
        '[page.title]',
        '[page.subtitle]',
        '[page.radarTitle]',
        '[search.placeholder]',
        '[filter.placeholder]',
        '[fullscreen.enter]',
        '[trendLegend.up.label]',
        '[entries.empty]',
      ]),
    );
    expect(untranslated(page)).toEqual([]);
  });

  it.each(['new', 'up', 'down'])(
    'provides the tooltip of the %s trend',
    async trend => {
      await renderPage();

      // Tooltips only open on focus that comes from the keyboard
      fireEvent.keyDown(document.body, { key: 'Tab' });
      act(() =>
        screen
          .getByRole('img', { name: `[trendLegend.${trend}.label]` })
          .focus(),
      );

      expect(await screen.findByRole('tooltip')).toHaveTextContent(
        `[trendLegend.${trend}.tooltip]`,
      );
    },
  );

  it('provides the label of the button that exits fullscreen', async () => {
    const page = await renderPage();

    // jsdom doesn't implement the Fullscreen API
    Object.defineProperty(document, 'fullscreenElement', {
      value: page,
      configurable: true,
    });
    try {
      fireEvent(document, new Event('fullscreenchange'));

      expect(
        screen.getByRole('button', { name: '[fullscreen.exit]' }),
      ).toBeInTheDocument();
      expect(untranslated(page)).toEqual([]);
    } finally {
      Reflect.deleteProperty(document, 'fullscreenElement');
    }
  });

  it('provides all texts in an entry and its details', async () => {
    const page = await renderPage();

    fireEvent.click(
      screen.getByRole('button', { name: /^data typescript/, expanded: false }),
    );
    fireEvent.click(await screen.findByText('[entries.details]'));

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('[entryDetails.movedInDirection]'),
    ).toBeInTheDocument();
    expect(untranslated(page)).toEqual([]);
    expect(
      within(dialog).getByText('[entryDetails.close]'),
    ).toBeInTheDocument();
  });

  it('provides all texts in the ring legend and the filter menu', async () => {
    const page = await renderPage();

    fireEvent.click(screen.getAllByTestId('info-icon')[0].closest('button')!);
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getAllByText('[ringLegend.schemaHelp]'),
    ).not.toHaveLength(0);
    expect(untranslated(page)).toEqual([]);
    fireEvent.click(within(dialog).getByText('[ringLegend.close]'));

    fireEvent.click(await screen.findByLabelText('[filter.label]'));
    expect(
      await screen.findByPlaceholderText('[filter.searchPlaceholder]'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('[filter.ring]')).not.toHaveLength(0);
    expect(screen.getAllByText('[filter.quadrant]')).not.toHaveLength(0);
    expect(untranslated(page)).toEqual([]);
  });
});
