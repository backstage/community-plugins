# agentgateway backend

Backend plugin that reads [agentgateway](https://agentgateway.dev) resources from one or more Kubernetes clusters and serves them to the agentgateway frontend plugin and the agentgateway catalog module.

It reads, and never writes:

- Gateway API `GatewayClass`, `Gateway` and `HTTPRoute` resources, limited to Gateways that use the agentgateway controller (`agentgateway.dev/agentgateway`)
- `AgentgatewayBackend` resources (MCP, A2A, AI/LLM and static backends)
- `AgentgatewayPolicy` resources, including MCP tool authorization rules
- `Service` resources whose ports use an MCP `appProtocol` (`agentgateway.dev/mcp`, `agentgateway.dev/mcp-sse`, and the older `kgateway.dev/mcp` and `kgateway.dev/mcp-sse`), so that selector-based MCP targets can be resolved

It links routes to backends and policies to what they target. It reports health from status conditions, so a `PartiallyValid` backend (for example one with a missing secret) shows as degraded. A Gateway whose proxy Deployment has no ready pods also shows as degraded, even when its status says `Programmed`.

## Installation

```sh
# From your Backstage root directory
yarn --cwd packages/backend add @backstage-community/plugin-agentgateway-backend
```

```ts
// packages/backend/src/index.ts
backend.add(import('@backstage-community/plugin-agentgateway-backend'));
```

## Configuration

```yaml
agentgateway:
  # How long cluster state is cached, in seconds. Defaults to 30.
  cacheTtlSeconds: 30
  clusters:
    - name: production
      url: https://kubernetes.example.com
      authProvider: serviceAccount # default when url is set
      serviceAccountToken: ${AGENTGATEWAY_K8S_TOKEN}
      caData: ${AGENTGATEWAY_K8S_CA}
      # Optional: only read these namespaces. Defaults to all namespaces.
      namespaces: [ai-platform]
    - name: local
      authProvider: kubeconfig # default without url; uses the current context
      # context: kind-dev
```

`authProvider` can be:

- `serviceAccount`: `url` plus `serviceAccountToken`, and `caData` if the cluster uses a private CA
- `inCluster`: the service account of the pod Backstage runs in
- `kubeconfig`: your local kubeconfig, which is meant for development

Cluster names must be unique. They appear in entity annotations and API paths.

### Kubernetes RBAC

The identity Backstage uses needs read-only access:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: backstage-agentgateway-reader
rules:
  - apiGroups: [gateway.networking.k8s.io]
    resources: [gatewayclasses, gateways, httproutes]
    verbs: [list]
  - apiGroups: [agentgateway.dev]
    resources: [agentgatewaybackends, agentgatewaypolicies]
    verbs: [list]
  - apiGroups: ['']
    resources: [services]
    verbs: [list]
  # Optional: proxy readiness for Gateway health
  - apiGroups: [apps]
    resources: [deployments]
    verbs: [list]
  # Optional: MCP selector targets that select Services by namespace labels
  - apiGroups: ['']
    resources: [namespaces]
    verbs: [list]
```

Without the optional rules, the plugin still works. Gateway health then comes only from the Gateway status, and namespace-selector targets show as not resolved.

The plugin does not read Secrets.

## Permissions

The plugin registers two permissions:

| Permission                 | Grants                                                                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `agentgateway.read`        | Every endpoint below. Without it, requests are rejected with 403.                                                             |
| `agentgateway.policy.read` | The `/policies` endpoint and the CEL expressions of access rules. Without it, rules still list the tool names they reference. |

Backend-to-backend requests (such as those from the catalog module) are allowed unless you restrict them with external access `accessRestrictions`. If you do, include `agentgateway.read`.

## API

All endpoints are under `/api/agentgateway` and need user or service credentials, except `/health`.

| Endpoint                                  | Returns                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `GET /health`                             | `{ "status": "ok" }`                                                      |
| `GET /overview`                           | Clusters, gateways, backends and policies in one response                 |
| `GET /gateways`                           | agentgateway Gateways with their listeners and addresses                  |
| `GET /backends?type=mcp\|a2a\|llm`        | Backends with routes, attached policies, access rules and MCP/LLM details |
| `GET /backends/:cluster/:namespace/:name` | One backend, or 404                                                       |
| `GET /policies`                           | Policies and their rules (needs `agentgateway.policy.read`)               |

If a cluster can't be reached, its last known state is still returned and the cluster is marked `reachable: false`. `lastSuccessAt` is the time of the last successful read, and is missing if there was none since the backend started. In that case the catalog module does not remove any entities.

## Limitations

- Access rules are the rules that policies **declare**. Whether a particular caller can use a tool depends on evaluating the CEL expressions against that caller's identity. The plugin does not do that.
