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

import { ReactNode } from 'react';
import useAsync from 'react-use/esm/useAsync';
import { ExploreTool } from '@backstage-community/plugin-explore-common';
import {
  FilterPredicate,
  filterPredicateToFilterFunction,
} from '@backstage/filter-predicates';
import { ToolCard } from '../ToolCard';
import {
  Content,
  ContentHeader,
  EmptyState,
  ItemCardGrid,
  Progress,
  SupportButton,
  WarningPanel,
} from '@backstage/core-components';
import { useApi } from '@backstage/core-plugin-api';
import { Box, Text } from '@backstage/ui';
import { exploreApiRef } from '../../api';

/**
 * Filter for matching tools, either a predicate function or a declarative FilterPredicate.
 * @public
 */
export type ToolFilter = ((tool: ExploreTool) => boolean) | FilterPredicate;

/**
 * Group definition for organizing tools into labeled sections.
 * @public
 */
export type ToolGroup = {
  title: ReactNode;
  filter: ToolFilter;
};

/**
 * Props for {@link ToolExplorerContent}.
 * @public
 */
export type ToolExplorerContentProps = {
  title?: string;
  groups?: ToolGroup[];
  filter?: ToolFilter;
  sort?: (a: ExploreTool, b: ExploreTool) => number;
};

function toFilterFn(filter: ToolFilter): (tool: ExploreTool) => boolean {
  return typeof filter === 'function'
    ? filter
    : filterPredicateToFilterFunction<ExploreTool>(filter);
}

const Body = ({
  groups,
  filter,
  sort,
}: Pick<ToolExplorerContentProps, 'groups' | 'filter' | 'sort'>) => {
  const exploreApi = useApi(exploreApiRef);

  const {
    value: tools,
    loading,
    error,
  } = useAsync(async () => {
    return (await exploreApi.getTools())?.tools;
  }, [exploreApi]);

  if (loading) {
    return <Progress />;
  }

  if (error) {
    return <WarningPanel title="Failed to load tools" />;
  }

  let processedTools = tools ? [...tools] : [];

  if (filter) {
    processedTools = processedTools.filter(toFilterFn(filter));
  }

  if (sort) {
    processedTools.sort(sort);
  }

  if (!processedTools.length) {
    return (
      <EmptyState
        missing="info"
        title="No tools to display"
        description="You haven't added any tools yet."
      />
    );
  }

  if (!groups?.length) {
    return (
      <ItemCardGrid>
        {processedTools.map((tool, index) => (
          <ToolCard key={index} card={tool} />
        ))}
      </ItemCardGrid>
    );
  }

  const matchedTools = new Set<ExploreTool>();
  const sections: { title: ReactNode; tools: ExploreTool[] }[] = [];

  for (const group of groups) {
    const groupTools = processedTools.filter(toFilterFn(group.filter));
    if (groupTools.length > 0) {
      groupTools.forEach(tool => matchedTools.add(tool));
      sections.push({ title: group.title, tools: groupTools });
    }
  }

  const otherTools = processedTools.filter(tool => !matchedTools.has(tool));
  if (otherTools.length > 0) {
    sections.push({ title: 'Other', tools: otherTools });
  }

  return (
    <>
      {sections.map((section, sectionIndex) => (
        <Box key={sectionIndex} mb="4">
          <Box mb="2">
            <Text variant="title-small" as="h3">
              {section.title}
            </Text>
          </Box>
          <ItemCardGrid>
            {section.tools.map((tool, toolIndex) => (
              <ToolCard key={toolIndex} card={tool} />
            ))}
          </ItemCardGrid>
        </Box>
      ))}
    </>
  );
};

export const ToolExplorerContent = (props: ToolExplorerContentProps) => (
  <Content noPadding>
    <ContentHeader title={props.title ?? 'Tools'}>
      <SupportButton>Discover the tools in your ecosystem.</SupportButton>
    </ContentHeader>
    <Body groups={props.groups} filter={props.filter} sort={props.sort} />
  </Content>
);
