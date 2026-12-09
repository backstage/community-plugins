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
import { createDevApp } from '@backstage/dev-utils';
import {
  CatalogEntityPage,
  CatalogIndexPage,
  catalogPlugin,
  EntityAboutCard,
  EntityLayout,
  EntityLinksCard,
  EntitySwitch,
  isKind,
  isResourceType,
} from '@backstage/plugin-catalog';
import { Grid } from '@backstage/ui';

import {
  ClusterAvailableResourceCard,
  ClusterContextProvider,
  ClusterInfoCard,
} from '../src';
import { OcmIcon, OcmPage, ocmPlugin } from '../src/plugin';

const overviewContent = (
  <Grid.Root>
    <Grid.Item>
      <EntityAboutCard />
    </Grid.Item>
    <Grid.Item>
      <EntityLinksCard />
    </Grid.Item>
  </Grid.Root>
);

const clusterStatusContent = (
  <EntitySwitch>
    <EntitySwitch.Case if={isResourceType('kubernetes-cluster')}>
      <ClusterContextProvider>
        <Grid.Root>
          <Grid.Item>
            <ClusterInfoCard />
          </Grid.Item>
          <Grid.Item>
            <ClusterAvailableResourceCard />
          </Grid.Item>
        </Grid.Root>
      </ClusterContextProvider>
    </EntitySwitch.Case>
  </EntitySwitch>
);

const resourcePage = (
  <EntityLayout>
    <EntityLayout.Route path="/" title="Overview">
      {overviewContent}
    </EntityLayout.Route>
    <EntityLayout.Route path="/status" title="Status">
      {clusterStatusContent}
    </EntityLayout.Route>
  </EntityLayout>
);

const defaultEntityPage = (
  <EntityLayout>
    <EntityLayout.Route path="/" title="Overview">
      {overviewContent}
    </EntityLayout.Route>
  </EntityLayout>
);

const entityPage = (
  <EntitySwitch>
    <EntitySwitch.Case if={isKind('resource')} children={resourcePage} />
    <EntitySwitch.Case>{defaultEntityPage}</EntitySwitch.Case>
  </EntitySwitch>
);

createDevApp()
  .registerPlugin(catalogPlugin)
  .registerPlugin(ocmPlugin)
  .addPage({
    element: <CatalogIndexPage />,
    title: 'Catalog',
    path: '/catalog',
  })
  .addPage({
    path: '/catalog/:kind/:namespace/:name',
    element: <CatalogEntityPage />,
    children: entityPage,
  })
  .addPage({
    element: <OcmPage />,
    title: 'Clusters',
    path: '/ocm',
    icon: OcmIcon,
  })
  .render();
