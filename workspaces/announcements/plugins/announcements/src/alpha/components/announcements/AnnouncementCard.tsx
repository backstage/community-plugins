/*
 * Copyright 2024 The Backstage Authors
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
import { Announcement } from '@backstage-community/plugin-announcements-common';
import { useRouteRef } from '@backstage/core-plugin-api';
import { useAnnouncementsTranslation } from '@backstage-community/plugin-announcements-react';
import {
  Box,
  CardFooter,
  Text,
  Card,
  CardHeader,
  CardBody,
  Link,
  Flex,
} from '@backstage/ui';
import { formatAnnouncementStartTime } from '../../../components/utils/announcementDateUtils';
import { announcementViewRouteRef } from '../../../routes';
import {
  AnnouncementPublishedBy,
  AnnouncementTags,
  AnnouncementViewsCounter,
} from '../shared';

type AnnouncementCardProps = {
  announcement: Announcement;
  hideStartAt?: boolean;
  hideViewCount?: boolean;
};

export const AnnouncementCard = ({
  announcement,
  hideStartAt,
  hideViewCount,
}: AnnouncementCardProps) => {
  const { t } = useAnnouncementsTranslation();
  const viewAnnouncementLink = useRouteRef(announcementViewRouteRef);

  const subTitle = (
    <Box mt="1">
      <AnnouncementPublishedBy announcement={announcement} />

      {!hideStartAt && (
        <Text variant="body-x-small" as="p">
          {formatAnnouncementStartTime(
            announcement.start_at,
            t('announcementsCard.occurred'),
            t('announcementsCard.scheduled'),
            t('announcementsCard.today'),
          )}
        </Text>
      )}
    </Box>
  );

  return (
    <Card>
      <CardHeader>
        <Flex direction="column" gap="2">
          <Link
            variant="title-x-small"
            href={viewAnnouncementLink({ id: announcement.id })}
            truncate
          >
            {announcement.title}
          </Link>

          {subTitle}
        </Flex>
      </CardHeader>

      <CardBody>
        <Text>{announcement.excerpt}</Text>
      </CardBody>

      <CardFooter>
        <Flex justify="between" align="end" gap="4">
          <Box>
            <AnnouncementTags tags={announcement.tags} />
          </Box>
          {!hideViewCount && (
            <AnnouncementViewsCounter views={announcement.views} />
          )}
        </Flex>
      </CardFooter>
    </Card>
  );
};
