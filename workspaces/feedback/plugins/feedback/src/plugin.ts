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
  alertApiRef,
  createApiFactory,
  createComponentExtension,
  createPlugin,
  createRoutableExtension,
} from '@backstage/core-plugin-api';
import { coreApis } from '@backstage/frontend-plugin-api';

import { feedbackApiFactory } from './api';
import { entityRootRouteRef, rootRouteRef, viewDocsRouteRef } from './routes';

/**
 * @public
 */
export const feedbackPlugin = createPlugin({
  id: 'feedback',
  routes: {
    root: rootRouteRef,
    entityRoot: entityRootRouteRef,
  },
  externalRoutes: {
    viewDocs: viewDocsRouteRef,
  },
  apis: [
    feedbackApiFactory,
    createApiFactory({
      api: coreApis.toast,
      deps: { alertApi: alertApiRef },
      factory: ({ alertApi }) => ({
        post({ title, description, status }) {
          const message = [title, description]
            .filter(part => typeof part === 'string')
            .join(': ');
          let severity: 'error' | 'warning' | 'info' = 'info';
          if (status === 'danger') {
            severity = 'error';
          } else if (status === 'warning') {
            severity = 'warning';
          }
          alertApi.post({ message, severity });
          return { close() {} };
        },
      }),
    }),
  ],
});

/**
 * @public
 */
export const GlobalFeedbackPage = feedbackPlugin.provide(
  createRoutableExtension({
    name: 'GlobalFeedbackPage',
    component: () =>
      import('./components/GlobalFeedbackPage').then(m => m.GlobalFeedbackPage),
    mountPoint: rootRouteRef,
  }),
);

/**
 * @public
 */
export const EntityFeedbackPage = feedbackPlugin.provide(
  createRoutableExtension({
    name: 'EntityFeedbackPage',
    component: () =>
      import('./components/EntityFeedbackPage').then(m => m.EntityFeedbackPage),
    mountPoint: entityRootRouteRef,
  }),
);

/**
 * This component is deprecated in favout of `GlobalFeedbackComponent`, it will be removed in future
 * @public @deprecated use {@link GlobalFeedbackComponent}
 */
export const OpcFeedbackComponent = feedbackPlugin.provide(
  createComponentExtension({
    name: 'OpcFeedbackComponent',
    component: {
      lazy: () =>
        import('./components/OpcFeedbackComponent').then(
          m => m.OpcFeedbackComponent,
        ),
    },
  }),
);

/**
 * Global feedback component which uses same modal as entiy page, eliminating dependecny on other web components
 * @public
 */
export const GlobalFeedbackComponent = feedbackPlugin.provide(
  createComponentExtension({
    name: 'GlobalFeedbackComponent',
    component: {
      lazy: () =>
        import('./components/GlobalFeedbackComponent').then(
          m => m.GlobalFeedbackComponent,
        ),
    },
  }),
);
