/*
 * Copyright 2025 The Backstage Authors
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

import { RiEditLine } from '@remixicon/react';
import { ButtonLink, Tooltip, TooltipTrigger } from '@backstage/ui';
import {
  createTechDocsAddonExtension,
  TechDocsAddonLocations,
  useTechDocsReaderPage,
} from '@backstage/plugin-techdocs-react';
import { useRouteRef } from '@backstage/core-plugin-api';
import { useLocation } from 'react-router-dom';
import { editorRouteRef } from '../routes';
import { techdocsEditorPlugin } from '../plugin';
import { CompoundEntityRef, parseEntityRef } from '@backstage/catalog-model';

/**
 * Resolves the current TechDocs reader page to a docs-relative Markdown path.
 * Preserves nested directory segments and handles both directory URLs
 * (`guide/setup/`, `/`) and `.html` URLs (`guide/setup.html`, `index.html`).
 *
 * @internal
 */
export function resolveDocFilePath(
  canonicalUrl: string | null | undefined,
  entityRef: CompoundEntityRef,
  currentPathname?: string,
): string {
  const ns = (entityRef.namespace ?? 'default').toLocaleLowerCase('en-US');
  const kind = entityRef.kind.toLocaleLowerCase('en-US');
  const name = entityRef.name.toLocaleLowerCase('en-US');
  const entityPrefix = `/docs/${ns}/${kind}/${name}`;

  const extractRelativePath = (
    raw: string,
  ): { relPath: string; matchedEntityPrefix: boolean } => {
    let pathname = raw;
    try {
      pathname = new URL(raw, 'https://techdocs.local/').pathname;
    } catch {
      pathname = raw.split(/[?#]/)[0];
    }

    let matchedEntityPrefix = false;
    const lower = pathname.toLocaleLowerCase('en-US');
    const prefixIdx = lower.indexOf(entityPrefix);
    if (prefixIdx >= 0) {
      const afterPrefix = pathname.slice(prefixIdx + entityPrefix.length);
      if (afterPrefix === '' || afterPrefix.startsWith('/')) {
        pathname = afterPrefix;
        matchedEntityPrefix = true;
      }
    }

    const stripped = pathname.replace(/^\/+/, '');
    try {
      return { relPath: decodeURIComponent(stripped), matchedEntityPrefix };
    } catch {
      return { relPath: stripped, matchedEntityPrefix };
    }
  };

  let relPath = '';
  if (canonicalUrl) {
    const isAbsoluteUrl = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(canonicalUrl);
    const canonicalResult = extractRelativePath(canonicalUrl);
    if (
      isAbsoluteUrl &&
      !canonicalResult.matchedEntityPrefix &&
      currentPathname
    ) {
      relPath = extractRelativePath(currentPathname).relPath;
    } else {
      relPath = canonicalResult.relPath;
    }
  } else if (currentPathname) {
    relPath = extractRelativePath(currentPathname).relPath;
  }

  // Normalize empty / root / index paths
  if (!relPath || relPath === '.' || relPath === './') {
    return 'index.md';
  }
  if (relPath.startsWith('./')) {
    relPath = relPath.slice(2);
  }
  if (!relPath || relPath === 'index.html' || relPath === 'index.md') {
    return 'index.md';
  }

  if (relPath.endsWith('.html')) {
    return `${relPath.slice(0, -'.html'.length)}.md`;
  }
  if (relPath.endsWith('.md') || relPath.endsWith('.mdx')) {
    return relPath;
  }

  const trimmed = relPath.replace(/\/+$/, '');
  if (!trimmed) {
    return 'index.md';
  }
  return `${trimmed}.md`;
}

/**
 * TechDocs Subheader Addon that adds an "Edit this page" button to the
 * documentation reader, linking to the in-app editor.
 *
 * Add this to TechDocs in your `App.tsx`:
 *
 * ```tsx
 * <TechDocsReaderPage>
 *   <TechDocsEditPageAddon />
 *   ...
 * </TechDocsReaderPage>
 * ```
 *
 * @public
 */
export const TechDocsEditPageAddon = techdocsEditorPlugin.provide(
  createTechDocsAddonExtension({
    name: 'EditPage',
    location: TechDocsAddonLocations.Subheader,
    component: TechDocsEditPageAddonComponent,
  }),
);

function TechDocsEditPageAddonComponent() {
  const { entityRef, shadowRoot } = useTechDocsReaderPage();
  const editorRoute = useRouteRef(editorRouteRef);
  const location = useLocation();

  if (!entityRef || !editorRoute) return null;

  const ref = parseEntityRef(entityRef);
  const editorPath = editorRoute({
    namespace: ref.namespace ?? 'default',
    kind: ref.kind.toLocaleLowerCase('en-US'),
    name: ref.name,
  });

  // Detect the current doc path from the reader DOM or router pathname
  const canonicalUrl = shadowRoot
    ?.querySelector('link[rel="canonical"]')
    ?.getAttribute('href');
  const docFile = resolveDocFilePath(canonicalUrl, ref, location.pathname);
  const editorUrl = docFile
    ? `${editorPath}?file=${encodeURIComponent(docFile)}`
    : editorPath;

  return (
    <TooltipTrigger>
      {/* The subheader is a stretching flex row whose other addons are
          transparent icon buttons: center the fixed-height button vertically
          and keep it transparent so it doesn't read as a floating card. */}
      <ButtonLink
        size="small"
        variant="tertiary"
        iconStart={<RiEditLine size={16} />}
        href={editorUrl}
        style={{ alignSelf: 'center' }}
      >
        Edit this page
      </ButtonLink>
      <Tooltip>Edit this documentation page</Tooltip>
    </TooltipTrigger>
  );
}
