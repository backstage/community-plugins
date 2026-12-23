/*
 * Copyright 2021 The Backstage Authors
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

import { ReactElement } from 'react';
import { Flex, Text } from '@backstage/ui';
import {
  RiAlertLine,
  RiCheckboxCircleLine,
  RiTimeLine,
} from '@remixicon/react';
import { Status } from '../../types';

const statusIcons: Record<Status, ReactElement> = {
  proposed: (
    <RiAlertLine size={20} color="var(--bui-fg-warning)" aria-hidden="true" />
  ),
  ongoing: (
    <RiTimeLine size={20} color="var(--bui-fg-secondary)" aria-hidden="true" />
  ),
  completed: (
    <RiCheckboxCircleLine
      size={20}
      color="var(--bui-fg-positive)"
      aria-hidden="true"
    />
  ),
};

type Props = {
  status: Status;
};

export const StatusTag = ({ status }: Props) => {
  return (
    <Flex align="center" gap="1">
      {statusIcons[status]}
      <Text>{status}</Text>
    </Flex>
  );
};
