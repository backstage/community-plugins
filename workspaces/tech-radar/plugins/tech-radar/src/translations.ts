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

import { createTranslationRef } from '@backstage/frontend-plugin-api';

/**
 * Translation reference for the Tech Radar plugin.
 *
 * @alpha
 */
export const techRadarTranslationRef = createTranslationRef({
  id: 'tech-radar',
  messages: {
    page: {
      title: 'Tech Radar',
      subtitle: 'Pick the recommended technologies for your projects',
      radarTitle: 'Company Radar',
    },
    search: {
      placeholder: 'Search',
    },
    fullscreen: {
      enter: 'Enter fullscreen mode',
      exit: 'Exit fullscreen mode',
    },
    filter: {
      label: 'Filter',
      placeholder: 'Select filter',
      searchPlaceholder: 'Search...',
      selected_one: '{{count}} selected',
      selected_other: '{{count}} selected',
      ring: 'Ring',
      quadrant: 'Quadrant',
      quadrantButtons: 'Radar quadrant filter',
    },
    trendLegend: {
      new: {
        label: 'New',
        tooltip: 'New or unchanged',
      },
      up: {
        label: 'Trend up',
        tooltip: 'The recommendation has strengthened',
      },
      down: {
        label: 'Trend down',
        tooltip: 'The recommendation has weakened',
      },
    },
    ringLegend: {
      title: 'Legend',
      close: 'Close',
      missingDescription:
        'You add a description to this ring by modifying the tech radar file.',
      schemaHelp: 'Schema help.',
    },
    entries: {
      empty: 'No entries found',
      moved: 'Moved:',
      since: 'SINCE:',
      details: 'Details',
    },
    entryDetails: {
      movedInDirection: 'Moved in direction',
      movedToRing: 'Moved to ring',
      movedOnDate: 'Moved on date',
      description: 'Description',
      learnMore: 'Learn more',
      close: 'Close',
    },
  },
});
