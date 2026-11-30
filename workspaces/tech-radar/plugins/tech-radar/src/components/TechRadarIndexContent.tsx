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
import type { TechRadarSummary } from '@backstage-community/plugin-tech-radar-common';
import { Card, CardBody, Flex, Tag, TagGroup, Text } from '@backstage/ui';
import { Link } from 'react-router-dom';
import { RiRadarLine } from '@remixicon/react';

/**
 * The cards listing available radars. Kept separate from the page so tests
 * can render it without routing or permission providers.
 *
 * @internal
 */
export const TechRadarIndexContent = ({
  radars,
  canManage,
  onSelect,
}: {
  radars: TechRadarSummary[];
  canManage: boolean;
  onSelect: (id: string) => void;
}) => (
  <Flex direction="column" gap="4">
    {radars.map(radar => (
      <Link
        key={radar.id}
        to={`../${radar.id}`}
        onClick={() => onSelect(radar.id)}
      >
        <Card>
          <CardBody>
            <Flex align="center" gap="3">
              <RiRadarLine size={20} />
              <Text as="h3" variant="body-medium" weight="bold">
                {radar.title}
              </Text>
              <TagGroup>
                <Tag>
                  {radar.managedBy === 'database' ? 'UI managed' : 'Config'}
                </Tag>
              </TagGroup>
            </Flex>
            {radar.description && (
              <Text variant="body-small" color="secondary">
                {radar.description}
              </Text>
            )}
            {radar.entryCount !== undefined && (
              <Text variant="body-small" color="secondary">
                {radar.entryCount} entries
              </Text>
            )}
          </CardBody>
        </Card>
      </Link>
    ))}
    {canManage && (
      <Text variant="body-small" color="secondary">
        Create and edit radars from the radar detail page.
      </Text>
    )}
  </Flex>
);
