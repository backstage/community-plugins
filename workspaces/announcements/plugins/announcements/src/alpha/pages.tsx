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
import {
  compatWrapper,
  convertLegacyRouteRef,
} from '@backstage/core-compat-api';
import { PageBlueprint } from '@backstage/frontend-plugin-api';
import { RiMegaphoneLine } from '@remixicon/react';
import { z } from 'zod';
import { rootRouteRef } from '../routes';

/**
 * The announcements page provides a filterable list of announcements.
 *
 * @remarks
 * Extension ID: `page:announcements`
 *
 * @alpha
 */
export const announcementsPage = PageBlueprint.makeWithOverrides({
  configSchema: {
    hideStartAt: z.boolean().optional(),
    hideViewCount: z.boolean().optional(),
    markdownRenderer: z.enum(['backstage', 'md-editor']).optional(),
  },
  factory: (originalFactory, { config }) =>
    originalFactory({
      path: '/announcements',
      title: 'Announcements',
      icon: <RiMegaphoneLine />,
      routeRef: convertLegacyRouteRef(rootRouteRef),
      loader: async () =>
        import('../Router').then(m =>
          compatWrapper(
            <m.Router
              title={config.title}
              hideStartAt={config.hideStartAt}
              hideViewCount={config.hideViewCount}
              markdownRenderer={config.markdownRenderer}
            />,
          ),
        ),
    }),
});
