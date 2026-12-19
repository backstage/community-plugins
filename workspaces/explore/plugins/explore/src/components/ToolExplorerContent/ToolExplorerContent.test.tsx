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

import { ExploreTool } from '@backstage-community/plugin-explore-common';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { exploreApiRef } from '../../api';
import { ToolExplorerContent } from './ToolExplorerContent';

describe('<ToolExplorerContent />', () => {
  const exploreApi: jest.Mocked<typeof exploreApiRef.T> = {
    getTools: jest.fn(),
  };

  const Wrapper = ({ children }: { children?: ReactNode }) => (
    <TestApiProvider apis={[[exploreApiRef, exploreApi]]}>
      {children}
    </TestApiProvider>
  );

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('renders a grid of tools', async () => {
    const tools: ExploreTool[] = [
      {
        title: 'Lighthouse',
        description:
          "Google's Lighthouse tool is a great resource for benchmarking and improving the accessibility, performance, SEO, and best practices of your website.",
        url: '/lighthouse',
        image:
          'https://raw.githubusercontent.com/GoogleChrome/lighthouse/8b3d7f052b2e64dd857e741d7395647f487697e7/assets/lighthouse-logo.png',
        tags: ['web', 'seo', 'accessibility', 'performance'],
      },
      {
        title: 'Tech Radar',
        description:
          'Tech Radar is a list of technologies, complemented by an assessment result, called ring assignment.',
        url: '/tech-radar',
        image:
          'https://storage.googleapis.com/wf-blogs-engineering-media/2018/09/fe13bb32-wf-tech-radar-hero-1024x597.png',
        tags: ['standards', 'landscape'],
      },
    ];
    exploreApi.getTools.mockResolvedValue({ tools });

    const { getByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent />
      </Wrapper>,
    );

    await waitFor(() => {
      expect(getByText('Lighthouse')).toBeInTheDocument();
      expect(getByText('Tech Radar')).toBeInTheDocument();
    });
  });

  it('renders a custom title', async () => {
    exploreApi.getTools.mockResolvedValue({ tools: [] });

    const { getByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent title="Our Tools" />
      </Wrapper>,
    );

    await waitFor(() => expect(getByText('Our Tools')).toBeInTheDocument());
  });

  it('renders empty state', async () => {
    exploreApi.getTools.mockResolvedValue({ tools: [] });

    const { getByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent />
      </Wrapper>,
    );

    await waitFor(() =>
      expect(getByText('No tools to display')).toBeInTheDocument(),
    );
  });

  it('filters tools with a callback function', async () => {
    const tools: ExploreTool[] = [
      {
        title: 'Lighthouse',
        description: 'Web auditing tool',
        url: '/lighthouse',
        image: 'https://example.com/lighthouse.png',
        tags: ['web', 'seo'],
      },
      {
        title: 'Tech Radar',
        description: 'Technology radar',
        url: '/tech-radar',
        image: 'https://example.com/tech-radar.png',
        tags: ['standards'],
      },
    ];
    exploreApi.getTools.mockResolvedValue({ tools });

    const { getByText, queryByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent
          filter={tool => Boolean(tool.tags?.includes('web'))}
        />
      </Wrapper>,
    );

    await waitFor(() => {
      expect(getByText('Lighthouse')).toBeInTheDocument();
      expect(queryByText('Tech Radar')).not.toBeInTheDocument();
    });
  });

  it('filters tools with a FilterPredicate', async () => {
    const tools: ExploreTool[] = [
      {
        title: 'Lighthouse',
        description: 'Web auditing tool',
        url: '/lighthouse',
        image: 'https://example.com/lighthouse.png',
        tags: ['web', 'seo'],
      },
      {
        title: 'Tech Radar',
        description: 'Technology radar',
        url: '/tech-radar',
        image: 'https://example.com/tech-radar.png',
        tags: ['standards'],
      },
    ];
    exploreApi.getTools.mockResolvedValue({ tools });

    const { getByText, queryByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent filter={{ tags: { $contains: 'standards' } }} />
      </Wrapper>,
    );

    await waitFor(() => {
      expect(getByText('Tech Radar')).toBeInTheDocument();
      expect(queryByText('Lighthouse')).not.toBeInTheDocument();
    });
  });

  it('renders empty state when filter excludes all tools', async () => {
    const tools: ExploreTool[] = [
      {
        title: 'Lighthouse',
        description: 'Web auditing tool',
        url: '/lighthouse',
        image: 'https://example.com/lighthouse.png',
        tags: ['web'],
      },
    ];
    exploreApi.getTools.mockResolvedValue({ tools });

    const { getByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent filter={() => false} />
      </Wrapper>,
    );

    await waitFor(() =>
      expect(getByText('No tools to display')).toBeInTheDocument(),
    );
  });

  it('sorts tools using a custom comparator', async () => {
    const tools: ExploreTool[] = [
      {
        title: 'Alpha',
        description: 'First alphabetically',
        url: '/alpha',
        image: 'https://example.com/alpha.png',
        tags: [],
      },
      {
        title: 'Zeta',
        description: 'Last alphabetically',
        url: '/zeta',
        image: 'https://example.com/zeta.png',
        tags: [],
      },
    ];
    exploreApi.getTools.mockResolvedValue({ tools });

    const { getByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent sort={(a, b) => b.title.localeCompare(a.title)} />
      </Wrapper>,
    );

    await waitFor(() => {
      const zeta = getByText('Zeta');
      const alpha = getByText('Alpha');
      expect(
        zeta.compareDocumentPosition(alpha) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  it('groups tools into sections and places unmatched tools under Other', async () => {
    const tools: ExploreTool[] = [
      {
        title: 'Lighthouse',
        description: 'Web auditing tool',
        url: '/lighthouse',
        image: 'https://example.com/lighthouse.png',
        tags: ['web'],
      },
      {
        title: 'Tech Radar',
        description: 'Technology radar',
        url: '/tech-radar',
        image: 'https://example.com/tech-radar.png',
        tags: ['standards'],
      },
    ];
    exploreApi.getTools.mockResolvedValue({ tools });

    const { getByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent
          groups={[
            {
              title: 'Web Tools',
              filter: tool => Boolean(tool.tags?.includes('web')),
            },
          ]}
        />
      </Wrapper>,
    );

    await waitFor(() => {
      expect(getByText('Web Tools')).toBeInTheDocument();
      expect(getByText('Lighthouse')).toBeInTheDocument();
      expect(getByText('Other')).toBeInTheDocument();
      expect(getByText('Tech Radar')).toBeInTheDocument();
    });
  });

  it('supports FilterPredicate in groups and omits empty groups', async () => {
    const tools: ExploreTool[] = [
      {
        title: 'Lighthouse',
        description: 'Web auditing tool',
        url: '/lighthouse',
        image: 'https://example.com/lighthouse.png',
        tags: ['web'],
      },
    ];
    exploreApi.getTools.mockResolvedValue({ tools });

    const { getByText, queryByText } = await renderInTestApp(
      <Wrapper>
        <ToolExplorerContent
          groups={[
            {
              title: 'Web Tools',
              filter: { tags: { $contains: 'web' } },
            },
            {
              title: 'Empty Group',
              filter: { tags: { $contains: 'nonexistent' } },
            },
          ]}
        />
      </Wrapper>,
    );

    await waitFor(() => {
      expect(getByText('Web Tools')).toBeInTheDocument();
      expect(getByText('Lighthouse')).toBeInTheDocument();
      expect(queryByText('Empty Group')).not.toBeInTheDocument();
      expect(queryByText('Other')).not.toBeInTheDocument();
    });
  });
});
