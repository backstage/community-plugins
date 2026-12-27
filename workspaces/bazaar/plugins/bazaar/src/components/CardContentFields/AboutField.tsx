/*
 * Copyright 2020 The Backstage Authors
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

import { useElementFilter } from '@backstage/core-plugin-api';
import { Flex, Text } from '@backstage/ui';
import { ReactNode } from 'react';
import styles from './AboutField.module.css';

/**
 * Props for {@link AboutField}.
 */
export interface AboutFieldProps {
  label: string;
  value?: string;
  children?: ReactNode;
}

export function AboutField(props: AboutFieldProps) {
  const { label, value, children } = props;

  const childElements = useElementFilter(children, c => c.getElements());

  // Content is either children or a string prop `value`
  const content =
    childElements.length > 0 ? (
      childElements
    ) : (
      <Text weight="bold" className={styles.value}>
        {value || `unknown`}
      </Text>
    );
  return (
    <Flex direction="column" gap="2">
      <Text
        as="h2"
        variant="body-x-small"
        weight="bold"
        color="secondary"
        className={styles.label}
      >
        {label}
      </Text>
      {content}
    </Flex>
  );
}
