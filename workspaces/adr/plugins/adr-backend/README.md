# ADR Backend

This ADR backend plugin is primarily responsible for the following:

- Provides a `DefaultAdrCollatorFactory`, which can be used in the search backend to index ADR documents associated with entities to your Backstage Search.

- Provides endpoints that use UrlReaders for getting ADR documents (used in the [ADR frontend plugin](../adr/README.md)).

## Install

## Setup your `integrations` config

First off you'll need to setup your `integrations` config inside your `app-config.yaml`. You can skip this step if it's already setup previously, and if you need help configuring this you can read the [integrations documentation](https://backstage.io/docs/integrations/)

### Install the package

Add the `@backstage-community/plugin-adr-backend` package to your backend:

```sh
# From your Backstage root directory
yarn --cwd packages/backend add @backstage-community/plugin-adr-backend
```

### New Backend System

The ADR backend plugin has support for the [new backend system](https://backstage.io/docs/backend-system/), here's how you can set that up:

In your `packages/backend/src/index.ts` make the following changes:

```diff
  const backend = createBackend();

+ backend.add(import('@backstage-community/plugin-adr-backend'));

// ... other feature additions

  backend.start();
```

## Indexing ADR documents for search

Refer to the [search-backend-module-adr](../search-backend-module-adr/README.md) documentation to integrate the search collator.

## Parsing custom ADR formats

By default, the plugin parses documents that follow the [MADR v3.0.0](https://github.com/adr/madr/tree/3.0.0)
and [MADR v2.x](https://github.com/adr/madr/tree/2.1.2) template formats. Front matter is only recognised in the
MADR v3 form: a `---` line at the start of the file and a closing line containing only `---`. If you use a different
ADR format, consider
writing a [module](https://backstage.io/docs/backend-system/architecture/modules) that extends this plugin and provides
a custom parser via
the [extension point](https://backstage.io/docs/backend-system/architecture/extension-points/) `adrExtensionPoint`. For
example, you can create a new module that provides a custom parser as follows:

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { adrExtensionPoint } from '@backstage-community/plugin-adr-backend';
import { createCustomAdrParser } from './parser';

export const adrModuleCustomAdrParser = createBackendModule({
  pluginId: 'adr',
  moduleId: 'custom-adr-parser',
  register(reg) {
    reg.registerInit({
      deps: {
        extensionPoint: adrExtensionPoint,
      },
      async init({ extensionPoint }) {
        extensionPoint.setAdrInfoParser(createCustomAdrParser());
      },
    });
  },
});
```

And in your `parser.ts`:

```ts
import { AdrInfoParser } from '@backstage-community/plugin-adr-common';

export const createCustomAdrParser = (): AdrInfoParser => {
  return (content: string, dateFormat?: string) => {
    // Your custom parsing logic here

    return {
      title: adrTitle,
      status: adrStatus,
      date: adrDate,
    };
  };
};
```
