# Linguist Backend

Welcome to the Linguist backend plugin! This plugin provides data for the Linguist frontend features.

## Setup

The following sections will help you get the Linguist Backend plugin setup and running.

### Up and Running

Here's how to get the backend up and running:

1. First we need to add the `@backstage-community/plugin-linguist-backend` package to your backend:

   ```sh
   # From the Backstage root directory
   yarn --cwd packages/backend add @backstage-community/plugin-linguist-backend
   ```

2. Then in your `packages/backend/src/index.ts` make the following changes:

   ```diff
     import { createBackend } from '@backstage/backend-defaults';

     const backend = createBackend();

     // ... other feature additions

   + backend.add(import('@backstage-community/plugin-linguist-backend'));

     backend.start();
   ```

3. Then update your `app-config.yaml` with your desired options, more details in the [Plugin Options](#plugin-options) section below, here's a basic example to get started:

   ```yaml
   # ... other config

   linguist:
     schedule:
       frequency:
         minutes: 2
       timeout:
         minutes: 2
       initialDelay:
         seconds: 15
     age:
       days: 30
     batchSize: 2
     useSourceLocation: false
   # ... other config
   ```

4. Now run `yarn start-backend` from the repo root
5. Finally open `http://localhost:7007/api/linguist/health` in a browser and it should return `{"status":"ok"}`

## Linguist Backend API

The linguist backend provides API documentation through OpenAPI. To view the OpenAPI spec for your backstage instance, consider installing [`@backstage/plugin-catalog-backend-module-backstage-openapi`](https://github.com/backstage/backstage/blob/master/plugins/catalog-backend-module-backstage-openapi/README.md).

## Plugin Options

The Linguist backend has various plugin options that you can provide in the `app-config.yaml` file that will allow you to configure various aspects of how it works. The following sections go into the details of these options

### Batch Size

The Linguist backend is setup to process entities by acting as a queue where it will pull down all the applicable entities from the Catalog and add them to it's database (saving just the `entityRef`). Then it will grab the `n` oldest entities that have not been processed to determine their languages and process them. To control the batch size simply provide that to the `app-config.yaml` file like this:

```yaml
# ... other config

linguist:
  batchSize: 2
# ... other config
```

**Note:** The default batch size is 20

### Kind

The default setup only processes entities of kind `['API', 'Component', 'Template']`. To control the `kind` that are processed add that in your `app-config.yaml` file like this:

```yaml
# ... other config

linguist:
  kind: ['Component']
# ... other config
```

### Refresh

The default setup will only generate the language breakdown for entities with the linguist annotation that have not been generated yet. If you want this process to also refresh the data you can do so by adding the `age` (as a `HumanDuration`) in your `app-config.yaml` file like this:

```yaml
# ... other config

linguist:
  age: { days: 30 }
# ... other config
```

With the `age` setup like this if the language breakdown is older than 15 days it will get regenerated. It's recommended that if you choose to use this configuration to set it to a large value - 30, 90, or 180 - as this data generally does not change drastically.

### Linguist JS options

The default setup will use the default [linguist-js](https://www.npmjs.com/package/linguist-js) options, a full list of the available options can be found [here](https://www.npmjs.com/package/linguist-js#API). Here's a simple example of using this in your `app-config.yaml` file:

```yaml
# ... other config

linguist:
  linguistJsOptions: { offline: true }
# ... other config
```

### Use Source Location

You may wish to use the `backstage.io/source-location` annotation over using the `backstage.io/linguist` as you may not be able to quickly add that annotation to your Entities. To do this you'll just need to set the `useSourceLocation` boolean to `true` in your `app-config.yaml` file:

```yaml
# ... other config

linguist:
  useSourceLocation: true
# ... other config
```

**Note:** This has the potential to cause a lot of processing, be very thoughtful about this before hand

## Actions Registry

The Linguist backend registers actions with the Backstage [Actions Registry](https://backstage.io/docs/backend-system/core-services/actions-registry), allowing other backend plugins and AI agents to invoke Linguist's language detection programmatically without going through the REST API.

### Available Actions

| Action ID                       | Description                                            | Attributes               |
| ------------------------------- | ------------------------------------------------------ | ------------------------ |
| `linguist:get-entity-languages` | Returns the language breakdown for a catalog entity    | `readOnly`, `idempotent` |
| `linguist:process-entities`     | Triggers processing for all pending and stale entities | —                        |

### Permissions

Both actions can be protected by permissions from `@backstage-community/plugin-linguist-common`. By default, all requests are allowed. Adopters can configure their [permission policy](https://backstage.io/docs/permissions/overview) to control access.

| Permission                  | Action   | Description                               |
| --------------------------- | -------- | ----------------------------------------- |
| `linguist.entities.read`    | `read`   | Controls access to `get-entity-languages` |
| `linguist.entities.process` | `update` | Controls access to `process-entities`     |

### Exposing via MCP

To expose Linguist actions to AI clients via the [Model Context Protocol](https://backstage.io/docs/ai/mcp-actions), add `linguist` to the actions plugin sources in your `app-config.yaml`:

```yaml
backend:
  actions:
    pluginSources:
      - linguist
```

## Metrics

The Linguist backend reports metrics about entity processing through the Backstage [Metrics service](https://backstage.io/docs/backend-system/core-services/metrics). They are collected with OpenTelemetry, so you need an exporter configured for your backend, such as Prometheus, to see them.

### Available Metrics

| Metric                                | Type      | Unit     | Attributes                    | Description                                                               |
| ------------------------------------- | --------- | -------- | ----------------------------- | ------------------------------------------------------------------------- |
| `linguist.entities.total`             | Gauge     | entities | —                             | Number of entities tracked by Linguist, recorded at the start of each run |
| `linguist.entities.pending`           | Gauge     | entities | —                             | Number of entities waiting to be processed, including stale entities      |
| `linguist.entity.processed`           | Counter   | entities | `result`: `success`/`failure` | Number of entities processed                                              |
| `linguist.entity.processing.duration` | Histogram | seconds  | `result`: `success`/`failure` | Time taken to fetch and analyze the source of a single entity             |
| `linguist.source.fetch.retries`       | Counter   | retries  | —                             | Number of times fetching an entity's source was retried after a failure   |

### Using the Metrics

- **Is processing keeping up?** If `linguist.entities.pending` keeps growing from run to run, entities are being added or going stale faster than they are processed. Increase the [batch size](#batch-size) or run the [schedule](#refresh) more often.
- **Are entities failing?** Watch the rate of `linguist.entity.processed` with `result="failure"`. A failed entity is not retried until it goes stale again, so failures otherwise only show up in the logs. A sudden rise often points to a broken integration or expired credentials.
- **Is processing slow?** Use `linguist.entity.processing.duration` to see how long entities take. Long times usually mean very large repositories, and they tell you how long a batch will take so you can set the schedule's timeout.
- **Is your source host struggling?** A rising `linguist.source.fetch.retries` means downloads are failing and being retried, often because of rate limiting or network problems. It can warn you before entities start failing outright.

## Links

- [Frontend part of the plugin](https://github.com/backstage/community-plugins/tree/main/workspaces/linguist/plugins/linguist)
- [The Backstage homepage](https://backstage.io)
