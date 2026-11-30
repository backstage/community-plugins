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
import { useRouteRefParams } from '@backstage/frontend-plugin-api';
import { Header, Text } from '@backstage/ui';
import { techRadarDetailRouteRef } from '../plugin';
import { TechRadarPageContent } from './TechRadarPage';
import { useApi } from '@backstage/core-plugin-api';
import useSWR from 'swr';
import { techRadarManagementApiRef } from '../managementApiRef';

/**
 * Detail page for one radar: renders the upstream radar visualization with
 * the radar's own title.
 *
 * @public
 */
export const TechRadarRadarPage = () => {
  const { radarId } = useRouteRefParams(techRadarDetailRouteRef);
  const client = useApi(techRadarManagementApiRef);
  const { data: radars } = useSWR('radars', () => client.listRadars());
  const radar = radars?.find(candidate => candidate.id === radarId);

  return (
    <>
      <Header
        title={radar?.title ?? radarId}
        description={radar?.description ?? 'Technology radar'}
      />
      <TechRadarPageContent id={radarId} pageTitle={radar?.title} />
      <Text variant="body-small" color="secondary">
        Powered by the Tech Radar plugin.
      </Text>
    </>
  );
};
