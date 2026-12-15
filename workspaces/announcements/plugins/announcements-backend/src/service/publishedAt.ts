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
import { DateTime } from 'luxon';
import { AnnouncementModel } from './model';

/**
 * Returns the time an announcement becomes visible, or null if it isn't published.
 *
 * @internal
 */
export const getPublishedAt = ({
  active,
  start_at,
  published_at,
}: Pick<
  AnnouncementModel,
  'active' | 'start_at' | 'published_at'
>): DateTime | null => {
  const now = DateTime.now();
  if (start_at > now) {
    return active ? start_at : null;
  }
  if (published_at && published_at <= now) {
    return published_at;
  }
  return active ? now : null;
};
