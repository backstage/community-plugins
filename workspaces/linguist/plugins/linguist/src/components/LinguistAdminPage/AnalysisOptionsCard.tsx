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

import { ReactNode } from 'react';
import { Badge, Card, CardBody, CardHeader, Text } from '@backstage/ui';
import { LinguistAdminConfig } from '@backstage-community/plugin-linguist-common';
import { formatOptionValue, humanizeKey } from './format';
import styles from './LinguistAdminPage.module.css';

/** Options whose values are file paths or globs, shown in monospace. */
const PATH_OPTIONS = new Set(['ignoredFiles']);

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles.optionGroup}>
    <Text as="h3" variant="body-small" color="secondary">
      {label}
    </Text>
    <div className={styles.tags}>{children}</div>
  </div>
);

const Tag = ({ children, mono }: { children: ReactNode; mono?: boolean }) => (
  <Badge size="small" className={mono ? styles.tagMono : undefined}>
    {children}
  </Badge>
);

/**
 * The linguist-js options in a wide card: list values as tags, and yes/no
 * flags grouped into Enabled and Disabled so many options stay compact.
 */
export const AnalysisOptionsCard = ({
  options,
}: {
  options: LinguistAdminConfig['linguistJsOptions'];
}) => {
  const entries = Object.entries(options ?? {});
  const enabled = entries.filter(([, v]) => v === true).map(([k]) => k);
  const disabled = entries.filter(([, v]) => v === false).map(([k]) => k);
  const others = entries.filter(([, v]) => typeof v !== 'boolean');

  return (
    <Card className={styles.card}>
      <CardHeader>
        <Text as="h2" variant="title-x-small" weight="bold">
          Analysis options
        </Text>
        <Text as="p" variant="body-small" color="secondary">
          Passed to linguist-js when scanning a repository
        </Text>
      </CardHeader>
      <CardBody>
        {entries.length === 0 ? (
          <Text as="p" variant="body-small" color="secondary">
            No options are set, so the linguist-js defaults are used.
          </Text>
        ) : (
          <div className={styles.optionGrid}>
            {others.map(([key, value]) => (
              <Group key={key} label={humanizeKey(key)}>
                {Array.isArray(value) ? (
                  value.map(item => (
                    <Tag key={String(item)} mono={PATH_OPTIONS.has(key)}>
                      {formatOptionValue(item)}
                    </Tag>
                  ))
                ) : (
                  <Tag>{formatOptionValue(value)}</Tag>
                )}
              </Group>
            ))}
            {enabled.length > 0 && (
              <Group label="Enabled">
                {enabled.map(key => (
                  <Tag key={key}>{humanizeKey(key)}</Tag>
                ))}
              </Group>
            )}
            {disabled.length > 0 && (
              <Group label="Disabled">
                {disabled.map(key => (
                  <Tag key={key}>{humanizeKey(key)}</Tag>
                ))}
              </Group>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
};
