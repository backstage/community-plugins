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
import { screen } from '@testing-library/react';
import {
  renderInTestApp,
  TestApiProvider,
} from '@backstage/frontend-test-utils';
import { catalogApiRef, entityRouteRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { announcementsApiRef } from '@backstage-community/plugin-announcements-react';
import { Announcement } from '@backstage-community/plugin-announcements-common';
import { DateTime } from 'luxon';

import { ViewAnnouncementPage } from './ViewAnnouncementPage';
import { rootRouteRef } from '../../../routes';

const created = '2025-01-01T12:00:00.000Z';
const lastSeen = '2025-01-02T12:00:00.000Z';
const published = '2025-01-03T12:00:00.000Z';
const future = '2999-01-01T12:00:00.000Z';

const renderPage = async (dates: Partial<Announcement>) => {
  const announcementsApi = {
    announcementByID: jest.fn().mockResolvedValue({
      id: '1',
      category: { slug: 'category', title: 'Category' },
      title: 'Announcement',
      excerpt: 'Excerpt',
      body: 'Body',
      publisher: 'user:default/publisher',
      active: true,
      created_at: created,
      updated_at: created,
      start_at: created,
      ...dates,
    }),
    lastSeenDate: jest.fn().mockReturnValue(DateTime.fromISO(lastSeen)),
    markLastSeenDate: jest.fn(),
    dismissAnnouncement: jest.fn(),
  };

  renderInTestApp(
    <TestApiProvider
      apis={[
        [announcementsApiRef, announcementsApi],
        [catalogApiRef, catalogApiMock()],
      ]}
    >
      <ViewAnnouncementPage title="Announcements" />
    </TestApiProvider>,
    {
      mountedRoutes: {
        '/announcements': rootRouteRef,
        '/catalog/:namespace/:kind/:name': entityRouteRef,
      },
    },
  );
  await screen.findByText('Category');

  return announcementsApi;
};

describe('ViewAnnouncementPage', () => {
  it('marks the announcement and those published before it as seen', async () => {
    const api = await renderPage({ published_at: published });

    expect(api.dismissAnnouncement).toHaveBeenCalledTimes(1);
    expect(api.dismissAnnouncement).toHaveBeenCalledWith('1');
    expect(api.markLastSeenDate).toHaveBeenCalledTimes(1);
    expect(api.markLastSeenDate.mock.calls[0][0].toUTC().toISO()).toBe(
      '2025-01-03T11:59:59.999Z',
    );
  });

  it('only marks the announcement itself as seen when it has not started yet', async () => {
    const api = await renderPage({
      created_at: published,
      published_at: future,
      start_at: future,
    });

    expect(api.markLastSeenDate).not.toHaveBeenCalled();
    expect(api.dismissAnnouncement).toHaveBeenCalledTimes(1);
    expect(api.dismissAnnouncement).toHaveBeenCalledWith('1');
  });

  it('does not mark anything as seen when the announcement is a draft', async () => {
    const api = await renderPage({
      active: false,
      created_at: published,
      published_at: null,
    });

    expect(api.markLastSeenDate).not.toHaveBeenCalled();
    expect(api.dismissAnnouncement).not.toHaveBeenCalled();
  });
});
