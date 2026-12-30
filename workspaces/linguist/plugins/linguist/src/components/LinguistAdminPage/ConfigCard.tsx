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

import { Card, CardBody, CardHeader, Text } from '@backstage/ui';
import { LinguistAdminConfig } from '@backstage-community/plugin-linguist-common';
import { DetailList } from './DetailList';
import { formatDuration } from './format';
import styles from './LinguistAdminPage.module.css';

export const ConfigCard = ({ config }: { config: LinguistAdminConfig }) => {
  const age = formatDuration(config.age);
  return (
    <Card className={styles.card}>
      <CardHeader>
        <Text as="h2" variant="title-x-small" weight="bold">
          Configuration
        </Text>
        <Text as="p" variant="body-small" color="secondary">
          Values read from the linguist section of app-config
        </Text>
      </CardHeader>
      <CardBody>
        <DetailList
          items={[
            {
              label: 'Entity kinds',
              value: config.kind.join(', '),
            },
            {
              label: 'Batch size',
              value: `${config.batchSize} entities per run`,
            },
            {
              label: 'Refresh age',
              value: age ?? 'Never',
              hint: age
                ? 'Processed entities older than this are refreshed'
                : 'Processed entities are never refreshed',
            },
            {
              label: 'Source location',
              value: config.useSourceLocation ? 'Used' : 'Not used',
              hint: config.useSourceLocation
                ? 'Reads the backstage.io/source-location annotation'
                : 'Reads the backstage.io/managed-by-location annotation',
            },
          ]}
        />
      </CardBody>
    </Card>
  );
};
