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
  Content,
  Header as LegacyHeader,
  Page,
} from '@backstage/core-components';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { Container, Header } from '@backstage/ui';

import { FeedbackDetailsModal } from '../FeedbackDetailsModal';
import { FeedbackTable } from '../FeedbackTable';

function FeedbackPageContent() {
  return (
    <>
      <FeedbackDetailsModal />
      <FeedbackTable />
    </>
  );
}

export const GlobalFeedbackPage = (props: { themeId?: string }) => {
  const appTitle = useApi(coreApis.config).getString('app.title');
  return (
    <Page themeId={props.themeId || 'tool'}>
      <LegacyHeader title="Feedback" subtitle={`on ${appTitle}`} />
      <Content>
        <FeedbackPageContent />
      </Content>
    </Page>
  );
};

export const NewFrontendFeedbackPage = () => {
  const appTitle = useApi(coreApis.config).getString('app.title');
  return (
    <>
      <Header title="Feedback" description={`on ${appTitle}`} />

      <Container>
        <FeedbackPageContent />
      </Container>
    </>
  );
};
