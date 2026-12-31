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

import { Flex, Link, Text } from '@backstage/ui';
import { ProxmoxSearchDocument } from '@backstage-community/plugin-proxmox-common';
import { ResultHighlight } from '@backstage/plugin-search-common';
import { HighlightedSearchResultText } from '@backstage/plugin-search-react';
import { ReactNode } from 'react';
import { StatusDot } from '../components/common';

const KIND_LABELS: Record<ProxmoxSearchDocument['kind'], string> = {
  instance: 'Proxmox VE instance',
  node: 'Node',
  vm: 'Virtual machine',
  container: 'Container',
};

/** What the document is and where, without what the title already says. */
function describe(document: ProxmoxSearchDocument): string {
  const kind = KIND_LABELS[document.kind] ?? 'Proxmox resource';
  switch (document.kind) {
    case 'instance':
      return `${kind} ${document.instance}`;
    case 'node':
      return `${kind} of ${document.instanceTitle}`;
    default:
      return [
        `${kind}${document.template ? ' template' : ''} ${document.vmid}`,
        `node ${document.node}`,
        document.instanceTitle,
        document.pool ? `pool ${document.pool}` : undefined,
      ]
        .filter(Boolean)
        .join(' · ');
  }
}

function highlighted(
  highlight: ResultHighlight | undefined,
  field: string,
): ReactNode {
  const text = highlight?.fields[field];
  return text ? (
    <HighlightedSearchResultText
      text={text}
      preTag={highlight.preTag}
      postTag={highlight.postTag}
    />
  ) : undefined;
}

/**
 * A Proxmox resource among the results of the search page: its name as a
 * link to its page, what and where it is, its status and its tags.
 */
export function ProxmoxSearchResultListItem(props: {
  result?: Partial<ProxmoxSearchDocument>;
  highlight?: ResultHighlight;
  icon?: ReactNode;
}) {
  const { highlight, icon } = props;
  if (!props.result?.location) {
    return null;
  }
  const result = props.result as ProxmoxSearchDocument;
  const matchedText = highlighted(highlight, 'text');

  return (
    <Flex gap="3" align="start" style={{ minWidth: 0 }}>
      {icon}
      <Flex direction="column" gap="1" style={{ minWidth: 0 }}>
        <Text variant="title-x-small">
          <Link href={result.location}>
            {highlighted(highlight, 'title') ?? result.title}
          </Link>
        </Text>
        <Flex gap="3" align="center" style={{ flexWrap: 'wrap' }}>
          <Text variant="body-medium" color="secondary">
            {describe(result)}
          </Text>
          {result.status && <StatusDot status={result.status} />}
          {result.tags?.map(tag => (
            <Text key={tag} variant="body-small" color="secondary">
              #{tag}
            </Text>
          ))}
        </Flex>
        {matchedText && (
          <Text variant="body-small" color="secondary">
            {matchedText}
          </Text>
        )}
      </Flex>
    </Flex>
  );
}
