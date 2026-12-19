/*
 * Copyright 2025 The Backstage Authors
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
import { screen, fireEvent, waitFor } from '@testing-library/react';
import {
  mockApis,
  TestApiProvider,
  renderInTestApp,
} from '@backstage/test-utils';
import { announcementsApiRef } from '@backstage-community/plugin-announcements-react';
import { AnnouncementsList } from '@backstage-community/plugin-announcements-common';
import { DateTime } from 'luxon';
import { NewAnnouncementBanner } from './NewAnnouncementBanner';
import { rootRouteRef } from '../../routes';
import { analyticsApiRef } from '@backstage/core-plugin-api';

const mockAnnouncementsApi = (announcements: AnnouncementsList) => ({
  announcements: jest.fn().mockResolvedValue(announcements),
  lastSeenDate: jest.fn().mockReturnValue(DateTime.now().minus({ days: 1 })),
  markLastSeenDate: jest.fn(),
  dismissAnnouncement: jest.fn(),
  isAnnouncementDismissed: jest.fn().mockReturnValue(false),
});

type AnalyticsMock = ReturnType<typeof mockApis.analytics.mock>;

const renderNewAnnouncementBanner = async (
  mockApi: any,
  analyticsApi?: AnalyticsMock,
) => {
  const analytics = analyticsApi ?? mockApis.analytics.mock();

  await renderInTestApp(
    <TestApiProvider
      apis={[
        [announcementsApiRef, mockApi],
        [analyticsApiRef, analytics],
      ]}
    >
      <NewAnnouncementBanner />
    </TestApiProvider>,
    {
      mountedRoutes: {
        '/': rootRouteRef,
      },
    },
  );

  return { analytics };
};

describe('NewAnnouncementBanner', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('renders announcement banner when there is an unseen announcement', async () => {
    const announcementsList: AnnouncementsList = {
      count: 1,
      results: [
        {
          id: '1',
          title: 'New Announcement',
          excerpt: 'This is a new announcement',
          body: 'Full details of the announcement',
          publisher: 'Publisher 1',
          created_at: DateTime.now().toISO(),
          updated_at: DateTime.now().toISO(),
          active: true,
          start_at: DateTime.now().toISO(),
          until_date: DateTime.now().plus({ days: 7 }).toISO(),
        },
      ],
    };

    await renderNewAnnouncementBanner(mockAnnouncementsApi(announcementsList));

    const titles = await screen.findAllByText(/New Announcement/i);
    expect(titles.length).toBeGreaterThan(0);
    expect(screen.getByText(/This is a new announcement/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link').length).toBeGreaterThan(0);
  });

  it('shows a draft that was published after the last seen announcement', async () => {
    const lastSeen = DateTime.fromISO('2025-01-02T12:00:00.000Z');
    const created = '2025-01-01T12:00:00.000Z';
    const draft = {
      id: 'draft',
      title: 'Activated draft',
      excerpt: 'Excerpt',
      body: 'Body',
      publisher: 'Publisher 1',
      created_at: created,
      updated_at: created,
      active: true,
      start_at: created,
    };
    const mockApi = mockAnnouncementsApi({
      count: 2,
      results: [
        { ...draft, published_at: '2025-01-03T12:00:00.000Z' },
        { ...draft, id: 'seen', title: 'Seen', published_at: lastSeen.toISO() },
      ],
    });
    mockApi.lastSeenDate.mockReturnValue(lastSeen);

    await renderNewAnnouncementBanner(mockApi);

    expect(await screen.findByText('Activated draft')).toBeInTheDocument();
    expect(screen.queryByText('Seen')).not.toBeInTheDocument();
    expect(mockApi.announcements).toHaveBeenCalledWith(
      expect.objectContaining({ max: 1, sortBy: 'published_at' }),
    );
  });

  it('hides the announcement banner when dismissed', async () => {
    const mockApi = mockAnnouncementsApi({
      count: 1,
      results: [
        {
          id: '1',
          title: 'New Announcement',
          excerpt: 'This is a new announcement',
          body: 'Full details of the announcement',
          publisher: 'Publisher 1',
          created_at: DateTime.now().toISO(),
          updated_at: DateTime.now().toISO(),
          active: true,
          start_at: DateTime.now().toISO(),
          until_date: DateTime.now().plus({ days: 7 }).toISO(),
        },
      ],
    });

    await renderNewAnnouncementBanner(mockApi);

    const dismissButton = await screen.findByRole('button', {
      name: /mark as seen/i,
    });
    fireEvent.click(dismissButton);

    await waitFor(() => {
      expect(screen.queryAllByText('New Announcement').length).toBe(0);
    });

    expect(mockApi.dismissAnnouncement).toHaveBeenCalledWith('1');
  });

  it('does not render when there are no unseen announcements', async () => {
    const mockApi = mockAnnouncementsApi({
      count: 0,
      results: [],
    });

    await renderNewAnnouncementBanner(mockApi);

    expect(screen.queryAllByText(/new announcement/i).length).toBe(0);
  });

  it('captures analytics view events when banner displays', async () => {
    const analyticsApi = mockApis.analytics.mock();
    const announcementsList: AnnouncementsList = {
      count: 1,
      results: [
        {
          id: '1',
          title: 'Viewed Announcement',
          excerpt: 'Look at me',
          body: 'Body',
          publisher: 'Publisher 1',
          created_at: DateTime.now().toISO(),
          updated_at: DateTime.now().toISO(),
          active: true,
          start_at: DateTime.now().toISO(),
          until_date: DateTime.now().plus({ days: 7 }).toISO(),
        },
      ],
    };

    await renderNewAnnouncementBanner(
      mockAnnouncementsApi(announcementsList),
      analyticsApi,
    );

    await waitFor(() => {
      expect(analyticsApi.captureEvent).toHaveBeenCalledTimes(1);
    });

    expect(analyticsApi.captureEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'view',
        subject: 'Viewed Announcement',
        attributes: {
          announcementId: '1',
          location: 'NewAnnouncementBanner',
        },
      }),
    );
  });

  it('captures analytics click events when banner link selected', async () => {
    const analyticsApi = mockApis.analytics.mock();
    const announcementsList: AnnouncementsList = {
      count: 1,
      results: [
        {
          id: '1',
          title: 'Clickable Banner Announcement',
          excerpt: 'Click me',
          body: 'Body',
          publisher: 'Publisher 1',
          created_at: DateTime.now().toISO(),
          updated_at: DateTime.now().toISO(),
          active: true,
          start_at: DateTime.now().toISO(),
          until_date: DateTime.now().plus({ days: 7 }).toISO(),
        },
      ],
    };

    await renderNewAnnouncementBanner(
      mockAnnouncementsApi(announcementsList),
      analyticsApi,
    );

    const links = await screen.findAllByRole('link');
    const link = links[0];
    fireEvent.click(link);

    await waitFor(() => {
      expect(analyticsApi.captureEvent).toHaveBeenCalled();
    });

    const events = analyticsApi.captureEvent.mock.calls.map(([event]) => event);

    expect(events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'view',
          subject: 'Clickable Banner Announcement',
          attributes: {
            announcementId: '1',
            location: 'NewAnnouncementBanner',
          },
        }),
      ]),
    );
  });
});
