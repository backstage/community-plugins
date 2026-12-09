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
import { Tag, TagGroup } from '@backstage/ui';

import {
  RiAlertLine,
  RiCheckLine,
  RiErrorWarningLine,
  type RemixiconComponentType,
} from '@remixicon/react';

import { ClusterNodesStatus } from '@backstage-community/plugin-ocm-common';

const NodeChip = ({
  status,
  Icon,
  count,
}: {
  status: 'success' | 'warning' | 'error';
  Icon: RemixiconComponentType;
  count: number;
}) => {
  if (!count) {
    return null;
  }
  return (
    <Tag
      icon={<Icon aria-hidden="true" />}
      size="medium"
      style={{
        color: `var(--bui-fg-${status}-on-bg)`,
        backgroundColor: `var(--bui-bg-${status})`,
        borderColor: `--bui-border-${status}`,
      }}
    >
      {count}
    </Tag>
  );
};

export const NodeChips = ({ nodes }: { nodes: ClusterNodesStatus[] }) => {
  const readyChipsNodes = nodes.filter(node => node.status === 'True').length;
  // TODO: Check if not ready correctly
  const notReadyNodesCount = nodes.filter(
    node => node.status === 'False',
  ).length;

  if (nodes.length === 0) {
    return <>-</>;
  }

  return (
    <TagGroup>
      <NodeChip status="success" Icon={RiCheckLine} count={readyChipsNodes} />
      <NodeChip status="error" Icon={RiAlertLine} count={notReadyNodesCount} />
      <NodeChip
        status="warning"
        Icon={RiErrorWarningLine}
        count={nodes.length - readyChipsNodes - notReadyNodesCount}
      />
    </TagGroup>
  );
};
