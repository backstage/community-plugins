# @backstage-community/plugin-catalog-backend-module-agentgateway

Catalog module that adds [agentgateway](https://agentgateway.dev) resources to the Software Catalog. It reads them through the agentgateway backend plugin, so it needs no Kubernetes access of its own.

| agentgateway resource                 | Catalog entities                                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `Gateway` (agentgateway GatewayClass) | `Resource` of type `ai-gateway`                                                                               |
| `AgentgatewayBackend` with `mcp`      | `Component` of type `mcp-server`, plus an `API` of type `mcp` that it provides, describing routes and targets |
| `AgentgatewayBackend` with `a2a`      | `Component` of type `ai-agent`                                                                                |
| `AgentgatewayBackend` with `ai`       | `Resource` of type `llm-provider`, tagged with the provider names                                             |

Each backend entity `dependsOn` the Gateways it is routed through, so the catalog graph shows how the gateway connects to its backends. Every entity is tagged `agentgateway`. It also carries the `agentgateway.dev/resource` annotation (`<cluster>/<namespace>/<name>`), which the frontend plugin uses to show its entity tab.

Entities are named `<cluster>.<namespace>.<name>`, with a `-api` suffix for APIs and `_gateway` for gateways. Names longer than 63 characters are shortened and get a hash suffix.

## Installation

Install and configure [`@backstage-community/plugin-agentgateway-backend`](../agentgateway-backend/README.md) first.

```sh
# From your Backstage root directory
yarn --cwd packages/backend add @backstage-community/plugin-catalog-backend-module-agentgateway
```

```ts
// packages/backend/src/index.ts
backend.add(
  import('@backstage-community/plugin-catalog-backend-module-agentgateway'),
);
```

## Configuration

All settings are optional.

```yaml
catalog:
  providers:
    agentgateway:
      schedule: # defaults: every minute, 1 minute timeout, 15 second initial delay
        frequency: { minutes: 5 }
        timeout: { minutes: 1 }
      defaultOwner: platform-team # defaults to "unknown"
      lifecycle: production # defaults to "production"
      system: ai-platform # optional
```

### Ownership

An entity's owner comes from the `backstage.io/owner` label or annotation on the Kubernetes object. If neither is set, `defaultOwner` is used. A `backstage.io/description` annotation sets the entity description.

```yaml
apiVersion: agentgateway.dev/v1alpha1
kind: AgentgatewayBackend
metadata:
  name: tools-mcp
  annotations:
    backstage.io/owner: platform-team
    backstage.io/description: Federated MCP backend exposing internal tools
```

Make sure your catalog `rules` allow the `Component`, `API` and `Resource` kinds.

If the backend plugin can't be reached, the provider logs a warning and keeps the existing entities until the next successful sync. If a cluster has been unreachable since the backend started, entities are added and updated but not removed until that cluster can be read.
