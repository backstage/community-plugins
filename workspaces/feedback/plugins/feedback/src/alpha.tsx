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

import { lazy, PropsWithChildren } from 'react';
import useAsync from 'react-use/lib/useAsync';
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
import {
  ApiBlueprint,
  AppRootElementBlueprint,
  createFrontendPlugin,
  coreApis,
  PageBlueprint,
  useApi,
} from '@backstage/frontend-plugin-api';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { RiFeedbackLine } from '@remixicon/react';

import { feedbackApiFactory } from './api';
import { entityRootRouteRef, rootRouteRef, viewDocsRouteRef } from './routes';

const feedbackApi = ApiBlueprint.make({
  params: defineParams => defineParams(feedbackApiFactory),
});

const feedbackPage = PageBlueprint.make({
  params: {
    path: '/feedback',
    routeRef: rootRouteRef,
    noHeader: true,
    loader: () =>
      import('./components/GlobalFeedbackPage/GlobalFeedbackPage').then(m => (
        <ReactRouterV6PageRouter>
          <m.NewFrontendFeedbackPage />
        </ReactRouterV6PageRouter>
      )),
  },
});

const entityFeedbackContent = EntityContentBlueprint.make({
  params: {
    path: 'feedback',
    title: 'Feedback',
    routeRef: entityRootRouteRef,
    filter: entity =>
      entity.metadata.annotations?.['feedback/type'] !== undefined,
    loader: () =>
      import('./components/EntityFeedbackPage').then(m => (
        <ReactRouterV6PageRouter>
          <m.EntityFeedbackPage />
        </ReactRouterV6PageRouter>
      )),
  },
});

function SignedInFeedbackWidget({ children }: PropsWithChildren) {
  const identityApi = useApi(coreApis.identity);
  const identity = useAsync(
    () => identityApi.getBackstageIdentity(),
    [identityApi],
  );

  return identity.value ? <>{children}</> : null;
}

const GlobalFeedback = lazy(() =>
  import('./components/GlobalFeedbackComponent').then(m => ({
    default: m.GlobalFeedbackComponent,
  })),
);

const feedbackButton = AppRootElementBlueprint.make({
  name: 'feedback-button',
  params: {
    element: (
      <SignedInFeedbackWidget>
        <GlobalFeedback />
      </SignedInFeedbackWidget>
    ),
  },
});

const OpcFeedback = lazy(() =>
  import('./components/OpcFeedbackComponent/OpcFeedbackComponent').then(m => ({
    default: m.NewFrontendOpcFeedbackComponent,
  })),
);

const opcFeedbackButton = AppRootElementBlueprint.make({
  name: 'opc-feedback',
  disabled: true,
  params: {
    element: (
      <SignedInFeedbackWidget>
        <OpcFeedback />
      </SignedInFeedbackWidget>
    ),
  },
});

/** @alpha */
export default createFrontendPlugin({
  pluginId: 'feedback',
  title: 'Feedback',
  icon: <RiFeedbackLine />,
  info: { packageJson: () => import('../package.json') },
  routes: {
    root: rootRouteRef,
    entityRoot: entityRootRouteRef,
  },
  externalRoutes: {
    viewDocs: viewDocsRouteRef,
  },
  extensions: [
    feedbackApi,
    feedbackPage,
    entityFeedbackContent,
    feedbackButton,
    opcFeedbackButton,
  ],
});
