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
import { useEffect } from 'react';
import useAsync from 'react-use/lib/useAsync';
import { DateTime } from 'luxon';
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  Container,
  Flex,
  Header,
  Link,
  Text,
  Grid,
  Box,
  Skeleton,
  Tag,
  TagGroup,
} from '@backstage/ui';
import {
  useApi,
  useRouteRef,
  useRouteRefParams,
  useAnalytics,
} from '@backstage/core-plugin-api';
import { RiHashtag, RiPriceTag3Line } from '@remixicon/react';
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import {
  announcementsApiRef,
  useAnnouncementsTranslation,
} from '@backstage-community/plugin-announcements-react';
import {
  Announcement,
  Tag as AnnouncementTag,
  Category,
} from '@backstage-community/plugin-announcements-common';

import { getPublishedAt } from '../../../components/utils/announcementDateUtils';
import { announcementViewRouteRef, rootRouteRef } from '../../../routes';
import {
  MarkdownRenderer,
  MarkdownRendererTypeProps,
} from '../../../components';
import { BackToAnnouncementsButton } from '../shared';

const AnnouncementCategoryBadge = (props: {
  category: Category | undefined;
}) => {
  const { category } = props;
  const announcementsLink = useRouteRef(rootRouteRef);

  if (!category) {
    return null;
  }

  return (
    <Link
      href={`${announcementsLink()}?category=${category.slug}`}
      color="secondary"
      variant="body-small"
    >
      <Flex align="center" gap="2">
        <RiPriceTag3Line size={16} /> {category?.title}
      </Flex>
    </Link>
  );
};

const AnnouncementTagsTagGroup = (props: { tags: AnnouncementTag[] }) => {
  const announcementsLink = useRouteRef(rootRouteRef);
  const { t } = useAnnouncementsTranslation();
  return (
    <TagGroup aria-label={t('viewAnnouncementPage.tagsAriaLabel')}>
      {props.tags.map(tag => (
        <Tag
          key={tag.slug}
          size="small"
          href={`${announcementsLink()}?tag=${tag.slug}`}
        >
          <RiHashtag size={10} /> {tag.title}
        </Tag>
      ))}
    </TagGroup>
  );
};

type AnnouncementDetailsCardProps = {
  announcement: Announcement;
  markdownRenderer?: MarkdownRendererTypeProps;
};

const AnnouncementDetailsCard = (props: AnnouncementDetailsCardProps) => {
  const { announcement, markdownRenderer } = props;
  const { title, category, body, on_behalf_of, publisher, tags } = announcement;

  const announcementsApi = useApi(announcementsApiRef);
  const analytics = useAnalytics();
  const { t } = useAnnouncementsTranslation();

  useEffect(() => {
    // Drafts can still change before they're published
    if (!announcement.active) {
      return;
    }
    announcementsApi.dismissAnnouncement(announcement.id);

    const publishedAt = DateTime.fromISO(
      announcement.published_at ?? announcement.created_at,
    );
    // Just before it, since all announcements scheduled for a day have the same date
    const seenUntil = publishedAt.minus({ milliseconds: 1 });
    if (
      publishedAt <= DateTime.now() &&
      seenUntil > announcementsApi.lastSeenDate()
    ) {
      announcementsApi.markLastSeenDate(seenUntil);
    }
  }, [announcementsApi, announcement]);

  useEffect(() => {
    if (!announcement) {
      return;
    }

    analytics.captureEvent('view', announcement.title, {
      attributes: {
        announcementId: announcement.id,
        location: 'AnnouncementPage',
      },
    });
  }, [analytics, announcement]);

  return (
    <Card>
      <Box
        style={{
          borderBottom: 'solid 1px #e0e0e0',
          paddingBottom: 16,
          paddingRight: 8,
        }}
      >
        <CardHeader>
          <Flex justify="between" pb="3">
            <AnnouncementCategoryBadge category={category} />

            <Text variant="body-small" as="p">
              {getPublishedAt(announcement).toRelative()}
            </Text>
          </Flex>
          <Text variant="title-medium" as="h2">
            {title}
          </Text>

          <Text variant="body-small" as="p">
            {t('viewAnnouncementPage.by')}{' '}
            <EntityRefLink entityRef={on_behalf_of || publisher} hideIcon />
          </Text>
        </CardHeader>
      </Box>

      <CardBody>
        <AnnouncementTagsTagGroup tags={tags ?? []} />
        <MarkdownRenderer content={body} rendererType={markdownRenderer} />
      </CardBody>
    </Card>
  );
};

type ViewAnnouncementPageProps = {
  title: string;
  markdownRenderer?: MarkdownRendererTypeProps;
};

export const ViewAnnouncementPage = (props: ViewAnnouncementPageProps) => {
  const { id } = useRouteRefParams(announcementViewRouteRef);
  const announcementsApi = useApi(announcementsApiRef);
  const { t } = useAnnouncementsTranslation();

  const {
    value: announcement,
    loading,
    error,
  } = useAsync(async () => announcementsApi.announcementByID(id), [id]);

  if (loading) {
    return <Skeleton />;
  } else if (error) {
    return <Alert status="danger" icon title={error.message} />;
  } else if (!announcement) {
    return (
      <Alert status="danger" icon title={t('viewAnnouncementPage.notFound')} />
    );
  }

  return (
    <Box>
      <Header title={`${announcement.title ?? ''}`} />

      <Container>
        <Grid.Root columns="1">
          <Grid.Item>
            <AnnouncementDetailsCard
              announcement={announcement}
              markdownRenderer={props.markdownRenderer}
            />
          </Grid.Item>

          <Grid.Item>
            <Box mb="8">
              <BackToAnnouncementsButton />
            </Box>
          </Grid.Item>
        </Grid.Root>
      </Container>
    </Box>
  );
};
