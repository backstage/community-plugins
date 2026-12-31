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
import { Flex, Text, VisuallyHidden } from '@backstage/ui';
import { RiEyeLine } from '@remixicon/react';
import { useAnnouncementsTranslation } from '@backstage-community/plugin-announcements-react';

export type AnnouncementViewsCounterProps = {
  views?: number;
};

export const AnnouncementViewsCounter = (
  props: AnnouncementViewsCounterProps,
) => {
  const { t } = useAnnouncementsTranslation();

  if (props.views === undefined) {
    return null;
  }

  return (
    <Flex align="center" gap="1" py="1.5" shrink={false}>
      <RiEyeLine size={14} color="var(--bui-fg-secondary)" aria-hidden />
      <Text variant="body-x-small" color="secondary">
        {props.views}
      </Text>
      <VisuallyHidden>{t('viewAnnouncementPage.views')}</VisuallyHidden>
    </Flex>
  );
};
