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

import '@one-platform/opc-feedback';

import { useRouteRef } from '@backstage/core-plugin-api';
import {
  coreApis,
  useAnalytics,
  useApi,
  useRouteRef as useFrontendRouteRef,
} from '@backstage/frontend-plugin-api';
import { useTheme } from '@mui/material/styles';

import { feedbackApiRef } from '../../api';
import { FeedbackCategory } from '../../models/feedback.model';
import { rootRouteRef, viewDocsRouteRef } from '../../routes';

const OpcFeedback = (props: {
  docsRoute?: () => string;
  feedbackRoute: () => string;
}) => {
  const appConfig = useApi(coreApis.config);
  const feedbackApi = useApi(feedbackApiRef);
  const toastApi = useApi(coreApis.toast);
  const analytics = useAnalytics();
  const theme = useTheme();

  const footer = JSON.stringify({
    name: appConfig.getString('app.title'),
    url: appConfig.getString('app.baseUrl'),
  });

  const hideDocsLink = appConfig.getOptionalBoolean(
    'feedback.customizations.hideDocsLink',
  );

  const projectId = appConfig.getString('feedback.baseEntityRef');
  const summaryLimit =
    appConfig.getOptionalNumber('feedback.summaryLimit') ?? 240;

  const template = appConfig.getOptional(
    'feedback.customizations.opcFeedbackTemplate',
  );

  useEffect(() => {
    const onSubmit = async (event: any) => {
      if (event.detail.data.summary.trim().length < 1) {
        toastApi.post({
          title: 'Summary cannot be empty',
          status: 'danger',
          timeout: 5000,
        });
        throw Error('Summary cannot be empty');
      }
      analytics.captureEvent('click', `submit - ${event.detail.data.summary}`);
      const lines = event.detail.data.summary.split('\n') as string[];
      const resp = await feedbackApi.createFeedback({
        summary: lines[0],
        description: lines.slice(1).join('\n'),
        projectId: projectId,
        url: window.location.href,
        userAgent: window.navigator.userAgent,
        tag:
          event.detail.data.category === 'BUG'
            ? event.detail.data.error
            : event.detail.data.experience,
        feedbackType:
          event.detail.data.category === 'BUG'
            ? FeedbackCategory.BUG
            : FeedbackCategory.FEEDBACK,
      });
      if (resp.error) {
        toastApi.post({
          title: 'An error occurred',
          description: resp.error,
          status: 'danger',
          timeout: 5000,
        });
        throw new Error(resp.error);
      } else {
        toastApi.post({
          title: resp.message as string,
          status: 'success',
          timeout: 5000,
        });
      }
    };
    const elem: any = document.querySelector('opc-feedback');
    if (elem) elem.onSubmit = onSubmit;
  }, [feedbackApi, projectId, analytics, toastApi]);

  return (
    <opc-feedback
      {...(!hideDocsLink && { docs: props.docsRoute?.() })}
      spa={props.feedbackRoute()}
      theme={theme.palette.mode === 'dark' ? 'dark' : 'blue'}
      app={footer}
      summaryLimit={summaryLimit}
      template={JSON.stringify(template)}
    />
  );
};

export const OpcFeedbackComponent = () => {
  const docsRoute = useRouteRef(viewDocsRouteRef);
  const feedbackRoute = useRouteRef(rootRouteRef);
  return <OpcFeedback docsRoute={docsRoute} feedbackRoute={feedbackRoute} />;
};

export const NewFrontendOpcFeedbackComponent = () => {
  const docsRoute = useFrontendRouteRef(viewDocsRouteRef);
  const feedbackRoute = useFrontendRouteRef(rootRouteRef);
  if (!feedbackRoute) {
    return null;
  }
  return <OpcFeedback docsRoute={docsRoute} feedbackRoute={feedbackRoute} />;
};
