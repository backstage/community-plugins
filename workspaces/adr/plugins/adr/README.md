# Architecture Decision Records (ADR) Plugin

Welcome to the ADR plugin!

This plugin allows you to explore ADRs (Architecture Decision Records) associated with your entities, as well as discover ADRs across other entities using Backstage Search. Use this to inform your own architectural decisions based on the experiences of previous projects.

![ADR tab](./docs/adr-tab.png)

## Setup

1. Install this plugin:

```bash
# From your Backstage root directory
yarn --cwd packages/app add @backstage-community/plugin-adr
```

2. Make sure the [ADR backend plugin](../adr-backend/README.md) is installed.

3. [Configure integrations](https://backstage.io/docs/integrations/) for all sites you would like to pull ADRs from.

### Entity Pages

1. Add the plugin as a tab to your Entity pages:

```jsx
// In packages/app/src/components/catalog/EntityPage.tsx
import { EntityAdrContent, isAdrAvailable } from '@backstage-community/plugin-adr';

...
// Note: Add to any other Pages as well (e.g. defaultEntityPage and websiteEntityPage)
const serviceEntityPage = (
  <EntityLayout>
    {/* other tabs... */}
    <EntityLayout.Route if={isAdrAvailable} path="/adrs" title="ADRs">
      <EntityAdrContent />
    </EntityLayout.Route>
  </EntityLayout>
```

2. Add `backstage.io/adr-location` annotation to your `catalog-info.yaml`:

```yaml
metadata:
  annotations:
    backstage.io/adr-location: <RELATIVE_PATH_TO_ADR_FILES_DIR>
```

The value for `backstage.io/adr-location` should be a path relative to your `catalog-info.yaml` file or an absolute URL to the directory which contains your ADR markdown files. The ADR directory must be in the same repository as the entity's source location, ADRs in other repositories are not shown.

For GitLab, a relative path needs the entity's source location to include a branch, such as `https://gitlab.com/org/service/-/tree/main/`. If the source location points at the project itself, use a full URL to the ADR directory instead, such as `https://gitlab.com/org/service/-/tree/main/docs/adrs`.

To show the ADRs of another entity, for example when the ADRs live in a different repository, add the `backstage.io/adr-entity` annotation with the ref of an entity that has the `backstage.io/adr-location` annotation in its own repository:

```yaml
metadata:
  annotations:
    backstage.io/adr-entity: system:default/platform
```

If both annotations are set, `backstage.io/adr-location` is used.

For example, if you have the following directory structure, you would set `backstage.io/adr-location: docs/adrs`:

```
repo-root/
  README.md
  src/
  catalog-info.yaml
  docs/
    adrs/
      0001-use-adrs.md
      0002-use-cloud.md
```

### Search

First, make sure to setup Backstage Search with the [ADR backend plugin](../adr-backend/README.md).
Afterwards, add the following code snippet to use `AdrSearchResultListItem` when the type of the search results is `adr`:

```tsx
// In packages/app/src/components/search/SearchPage.tsx
import { AdrSearchResultListItem } from '@backstage-community/plugin-adr';
import { AdrDocument } from '@backstage-community/plugin-adr-common';

...
// Optional - Add type to side pane
<SearchType.Accordion
  name="Result Type"
  defaultValue="software-catalog"
  types={[
    ...
    {
      value: 'adr',
      name: 'Architecture Decision Records',
      icon: <DocsIcon />,
    },
  ]}
/>
...

// In results
<SearchResult>
  {({ results }) => (
    <List>
      {results.map(({ type, document, highlight, rank }) => {
        switch (type) {
          ...
          case 'adr':
            return (
              <AdrSearchResultListItem
                key={document.location}
                // Not required if you're leveraging the new search results extensions available in v1.11+
                // https://backstage.io/docs/features/search/how-to-guides#2-using-an-extension-in-your-backstage-app
                result={document as AdrDocument}
              />
            );
          ...
        }
      })}
    </List>
  )}
</SearchResult>
```

## New Frontend System

### Setup

If you're using [feature discovery](https://backstage.io/docs/frontend-system/architecture/app/#feature-discovery), the plugin should be automatically discovered and enabled. Otherwise, you can manually enable the plugin by adding it to your app:

```tsx
// packages/app/src/App.tsx
import adrPlugin from '@backstage-community/plugin-adr/alpha';

const app = createApp({
  features: [
    // ...
    adrPlugin,
  ],
});
```

### Extensions

The following extensions are available in the plugin:

- `entity-content:adr/entity`
- `search-result-list-item:adr`
- `api:adr/adr-api`

## Custom ADR Status

A custom ADR status component can be used as follows:

```jsx
// CustomADRStatusComponent

import { useContext } from 'react';
import Chip from '@mui/material/Chip';
import { Theme, useTheme } from '@mui/material/styles';
import { EntityAdrListItemContext } from '@backstage-community/plugin-adr';

const getChipColors = (status: string, theme: Theme) => {
  switch (status.toLowerCase()) {
    case 'draft':
      return {
        backgroundColor: theme.palette.grey[300],
        color: theme.palette.grey[900],
      };
    case 'proposed':
      return {
        backgroundColor: theme.palette.info.main,
        color: theme.palette.info.contrastText,
      };
    case 'pending':
      return {
        backgroundColor: theme.palette.info.light,
        color: theme.palette.info.contrastText,
      };
    case 'accepted':
    case 'approved':
      return {
        backgroundColor: theme.palette.success.main,
        color: theme.palette.success.contrastText,
      };
    case 'rejected':
      return {
        backgroundColor: theme.palette.error.main,
        color: theme.palette.error.contrastText,
      };
    case 'deprecated':
    case 'superseded':
      return {
        backgroundColor: theme.palette.warning.main,
        color: theme.palette.warning.contrastText,
      };
    default:
      return {
        backgroundColor: theme.palette.grey[500],
        color: theme.palette.grey[50],
      };
  }
};

export const CustomADRStatusComponent = () => {
  const theme = useTheme();
  const listItemContext = useContext(EntityAdrListItemContext);

  const status = listItemContext?.adr?.status;
  if (!status) {
    return null;
  }

  const colors = getChipColors(status, theme);

  return (
    <Chip
      label={status}
      size="small"
      sx={{ textTransform: 'capitalize', m: 0, ...colors }}
    />
  );
};
```

```jsx
// some entity page
<EntityAdrContent statusComponent={<CustomADRStatusComponent />} />
```

## Custom ADR formats

By default, this plugin will parse ADRs according to the format specified by the [Markdown Architecture Decision Record (MADR) v2.x template](https://github.com/adr/madr/tree/2.1.2) or the [Markdown Any Decision Record (MADR) 3.x template](https://github.com/adr/madr/tree/3.0.0). Front matter is only recognised in the MADR 3.x form: a `---` line at the start of the file and a closing line containing only `---`. If your ADRs are written using a different format, you can apply the following customizations to correctly identify and parse your documents:

### Custom Filename/Path Format

In order to ensure the plugin fetches the correct ADR files (e.g. ignoring your template file), you can pass in an optional `filePathFilterFn` parameter to `EntityAdrContent` which will be called with each file path relative to the ADR location specified by `backstage.io/adr-location`. For example, the follow custom filter function will ignore the ADR template file and include files with a specific naming convention including those under a specified sub-directory:

```tsx
const myCustomFilterFn: AdrFilePathFilterFn = (path: string): boolean => {
  if (path === '0000-adr-template.md') {
    return false;
  }
  // Match all files following the pattern NNNN-title-with-dashes.md including those under decided-adrs/
  return /^(decided-adrs\/)?\d{4}-.+\.md$/.test(path);
}

...

<EntityAdrContent filePathFilterFn={myCustomFilterFn} />
```

### Custom Content Decorators

Your ADR Markdown content will typically be rendered in the UI as is with the exception of relative links/embeds being rewritten as absolute URLs so they can be linked correctly (e.g. `./my-diagram.png` => `<ABSOLUTE_ADR_DIR_URL>/my-diagram.png`). Depending on your ADR format, you may want to apply additional transformations to the content (e.g. hiding or formatting front matter in a different way). You can do so by passing in a list of custom content decorators for the optional `contentDecorators` parameter. Note that passing in this parameter will override the default decorators. If you want to include the default ones, make sure to add them as well:

```tsx
import {
  AdrReader,
  ...
} from '@backstage-community/plugin-adr';

...

const myCustomDecorator: AdrContentDecorator = ({ content, filename }) => {
  if (filename?.includes('security')) {
    // Apply security-specific formatting
    return { content: applySecurityFormatting(content) };
  }

  return { content: applyCustomContentTransformation(content) };
};

...

<EntityAdrContent contentDecorators={[
    AdrReader.decorators.createRewriteRelativeLinksDecorator(),
    AdrReader.decorators.createRewriteRelativeEmbedsDecorator(),
    AdrReader.decorators.createFrontMatterFormatterDecorator(),
    myCustomDecorator,
  ]}
/>
```
