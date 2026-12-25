# agentgateway

Plugins that bring [agentgateway](https://agentgateway.dev) into Backstage. They show the MCP servers, A2A agents, LLM providers and gateways that agentgateway serves, and the tool access its policies declare, both on a dedicated page and in the Software Catalog.

## Plugins

- [agentgateway](./plugins/agentgateway/README.md): frontend plugin with an overview page, an entity tab and an entity card
- [agentgateway-backend](./plugins/agentgateway-backend/README.md): backend plugin that reads agentgateway resources from Kubernetes (read-only)
- [catalog-backend-module-agentgateway](./plugins/catalog-backend-module-agentgateway/README.md): catalog module that turns those resources into catalog entities
- [agentgateway-common](./plugins/agentgateway-common/README.md): shared types, permissions and helpers

## Getting started

You need a Kubernetes cluster with the Gateway API and agentgateway installed, and `kubectl` pointed at it.

```sh
kubectl apply -f examples/kubernetes/demo.yaml -f examples/kubernetes/demo-servers.yaml
yarn install
yarn start
```

The dev app reads the cluster in your current kubeconfig context and runs at http://localhost:3000. The agentgateway page is at `/agentgateway`. The demo creates Gateways, MCP, A2A and LLM backends, and a policy with MCP tool authorization. `demo-servers.yaml` runs a small MCP server and A2A agent with canned data behind two of them; without it, those backends are accepted but don't respond. The two LLM backends show as degraded on purpose, because their API key secrets are not in the demo.
