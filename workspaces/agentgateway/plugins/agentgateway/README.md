# agentgateway

Frontend plugin for [agentgateway](https://agentgateway.dev), for Backstage apps that use the new frontend system. It shows the MCP servers, A2A agents, LLM providers and gateways that agentgateway serves, along with their health, routes and the tool access their policies declare.

It needs [`@backstage-community/plugin-agentgateway-backend`](../agentgateway-backend/README.md). For catalog entities and links, also install [`@backstage-community/plugin-catalog-backend-module-agentgateway`](../catalog-backend-module-agentgateway/README.md).

## Features

- **agentgateway page** (`/agentgateway`):
  - Counts with degraded totals.
  - A sortable list of backends with their status, paths, access rules and owner, linked to their catalog entities. Search by name, owner, path, tool or model, and filter by type or to degraded backends only.
  - A map of the same backends that shows how requests flow from gateways to upstream services and models. Large maps leave out the upstreams until you ask for them, and draw at most 50 backends, degraded ones first.
  - Gateways with their addresses, listeners and number of backends.
  - Alerts for clusters that can't be reached.
- **agentgateway entity tab**, shown on entities that have the `agentgateway.dev/resource` annotation:
  - The traffic path from gateways through the backend to its upstreams.
  - Status, with the controller's message when a resource is degraded. For backends, "Accepted" means that agentgateway accepted the configuration, not that the upstream responds. For gateways, "Healthy" also covers the proxy pods, if the backend plugin can read their Deployment.
  - MCP targets with their transport and failure mode, including a warning when one unavailable target fails every session.
  - LLM providers and models; agent endpoints.
  - Routes and the Gateways they use.
  - Declared tool access from `AgentgatewayPolicy` rules.
  - Status conditions.
  - For gateways: listeners and every backend routed through them.
- **Entity overview card** that summarizes health, paths and the tools named in access rules.

Both the tab and the card link back to the overview page.

The access section shows what policies **declare**: the tools they name and their CEL expressions. It does not check access for a particular caller. Users without the `agentgateway.policy.read` permission see the tool names but not the expressions.

## Installation

```sh
# From your Backstage root directory
yarn --cwd packages/app add @backstage-community/plugin-agentgateway
```

If your app discovers features automatically (`app.packages: all`), there is nothing else to do. Otherwise, add the plugin to your app:

```tsx
// packages/app/src/App.tsx
import agentgatewayPlugin from '@backstage-community/plugin-agentgateway';

export default createApp({
  features: [agentgatewayPlugin],
});
```

## Extensions

| Extension                     | Description                   |
| ----------------------------- | ----------------------------- |
| `api:agentgateway`            | Client for the backend plugin |
| `page:agentgateway`           | The `/agentgateway` page      |
| `entity-content:agentgateway` | The entity tab                |
| `entity-card:agentgateway`    | The entity overview card      |

They can be configured or turned off in `app-config.yaml`, for example:

```yaml
app:
  extensions:
    - entity-card:agentgateway: false
    - page:agentgateway:
        config:
          path: /ai-gateway
```

## Development

Run `yarn start` in the workspace root to start the dev app (frontend and backend). It reads the cluster named `local` from your current kubeconfig context. `examples/kubernetes/demo.yaml` contains sample resources.
