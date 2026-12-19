# explore

Welcome to the explore plugin!

This plugin helps to visualize the top level entities like domains, groups and tools in your ecosystem.

## Setup

The following sections will help you get the Explore plugin setup and running.

### Backend

You need to setup the
[Explore backend plugin](https://github.com/backstage/community-plugins/tree/main/workspaces/explore/plugins/explore-backend)
before you move forward with any of these steps if you haven't already.

### Installation

Install this plugin:

```bash
# From your Backstage root directory
yarn --cwd packages/app add @backstage-community/plugin-explore
```

### Add the plugin to your `packages/app`

Add the root page that the playlist plugin provides to your app. You can choose
any path for the route, but we recommend the following:

```diff
// packages/app/src/App.tsx
+ import { ExplorePage } from '@backstage-community/plugin-explore';

...

<FlatRoutes>
  <Route path="/catalog" element={<CatalogIndexPage />} />
  <Route path="/catalog/:namespace/:kind/:name" element={<CatalogEntityPage />}>
    {entityPage}
  </Route>
+  <Route path="/explore" element={<ExplorePage />} />
  ...
</FlatRoutes>
```

You may also want to add a link to the playlist page to your application
sidebar:

```diff
// packages/app/src/components/Root/Root.tsx
+import LayersIcon from '@material-ui/icons/Layers';

export const Root = ({ children }: PropsWithChildren<{}>) => (
  <SidebarPage>
    <Sidebar>
+      <SidebarItem icon={LayersIcon} to="explore" text="Explore" />
      ...
    </Sidebar>
```

### Use search result list item for Explore Tools

When you have your `packages/app/src/components/search/SearchPage.tsx` file
ready to make modifications, add the following code snippet to add the
`ToolSearchResultListItem` when the type of the search results are
`tool`.

```diff
+import { ToolSearchResultListItem } from '@backstage-community/plugin-explore';
+import BuildIcon from '@material-ui/icons/Build';

const SearchPage = () => {
 ...
  <SearchResult>
    {({ results }) => (
      <List>
        {results.map(({ type, document, highlight, rank }) => {
          switch (type) {
            ...
+            case 'tools':
+              return (
+                <ToolSearchResultListItem
+                  icon={<BuildIcon />}
+                  key={document.location}
+                  result={document}
+                  highlight={highlight}
+                  rank={rank}
+                />
+              );
          }
        })}
      </List>
    )}
    ...
  </SearchResult>
...
```

## New Frontend System

### Setup

If you're using [feature discovery](https://backstage.io/docs/frontend-system/architecture/app/#feature-discovery), the plugin should be automatically discovered and enabled. Otherwise, you can manually enable the plugin by adding it to your app:

```tsx
// packages/app/src/App.tsx
import explorePlugin from '@backstage-community/plugin-explore/alpha';

const app = createApp({
  features: [
    // ...
    explorePlugin,
  ],
});
```

### Extensions

The following extensions are available in the plugin:

- `api:explore`
- `page:explore`
- `nav-item:explore`
- `search-result-list-item:explore`

### Configuring the Tools Tab

You can customize the tools list (filtering, sorting, and grouping) directly in `app-config.yaml` using [`@backstage/filter-predicates`](https://github.com/backstage/backstage/tree/master/packages/filter-predicates):

```yaml
app:
  extensions:
    - page:explore:
        config:
          tools:
            title: Internal Tools
            sort: asc
            filter:
              $not:
                tags:
                  $contains: deprecated
            groups:
              - title: Web & SEO
                filter:
                  tags:
                    $contains: web
```

## Customization

Create a custom explore page in
`packages/app/src/components/explore/ExplorePage.tsx`.

```tsx
import {
  CatalogKindExploreContent,
  ExploreLayout,
} from '@backstage-community/plugin-explore';
import React from 'react';
import { InnerSourceExploreContent } from './InnerSourceExploreContent';

export const ExplorePage = () => {
  return (
    <ExploreLayout
      title="Explore the ACME corp ecosystem"
      subtitle="Browse our ecosystem"
    >
      <ExploreLayout.Route path="domains" title="Domains">
        <CatalogKindExploreContent kind="domain" />
      </ExploreLayout.Route>
      <ExploreLayout.Route path="systems" title="Systems">
        <CatalogKindExploreContent kind="system" />
      </ExploreLayout.Route>
      <ExploreLayout.Route path="inner-source" title="InnerSource">
        <InnerSourceExploreContent />
      </ExploreLayout.Route>
    </ExploreLayout>
  );
};

export const explorePage = <ExplorePage />;
```

Now register the new explore page in `packages/app/src/App.tsx`.

```diff
+import { explorePage } from './components/explore/ExplorePage';

const routes = (
  <FlatRoutes>
-    <Route path="/explore" element={<ExplorePage />} />
+    <Route path="/explore" element={<ExplorePage />}>
+      {explorePage}
+    </Route>
  </FlatRoutes>
);
```

### Customizing `ToolExplorerContent`

You can pass `groups`, `filter`, and `sort` props to `<ToolExplorerContent />` to organize tool cards into sections. Both callback functions and declarative `FilterPredicate` objects are supported; any tools that do not match a group are rendered under an `Other` section.

```tsx
<ToolExplorerContent
  filter={tool => !tool.tags?.includes('deprecated')}
  sort={(a, b) => a.title.localeCompare(b.title)}
  groups={[
    {
      title: 'Web Tools',
      filter: tool => Boolean(tool.tags?.includes('web')),
    },
    {
      title: 'Standards',
      filter: { tags: { $contains: 'standards' } },
    },
  ]}
/>
```
