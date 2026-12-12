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
import { Grid } from '@backstage/ui';

import { ClusterAvailableResourcesCard } from '../ClusterAvailableResourcesCard';
import { ClusterInfoCard } from '../ClusterInfoCard';

/**
 * Entity page content showing OCM cluster status and available resources.
 *
 * @public
 */
export const ClusterStatusEntityContent = () => (
  <Grid.Root>
    <Grid.Item colSpan={{ sm: '12', md: '6' }}>
      <ClusterInfoCard />
    </Grid.Item>
    <Grid.Item colSpan={{ sm: '12', md: '6' }}>
      <ClusterAvailableResourcesCard />
    </Grid.Item>
  </Grid.Root>
);
