# @backstage-community/plugin-agentgateway-common

Shared code for the agentgateway plugins:

- Types for the parts of the agentgateway and Gateway API resources that the plugins read, and the summarized model that the backend serves (`AgentgatewayOverview`, `BackendSummary`, `GatewaySummary`, `AccessRule` and others)
- The `agentgateway.read` and `agentgateway.policy.read` permissions
- The `agentgateway.dev/resource` and `agentgateway.dev/kind` annotations and helpers to read and write their values
- Helpers that derive health from status conditions, extract tool names referenced by CEL rules, and build the catalog entity references that the catalog module creates

You normally don't install this package directly. Add it if you write a permission policy that refers to the agentgateway permissions:

```ts
import { agentgatewayPolicyReadPermission } from '@backstage-community/plugin-agentgateway-common';
import { isPermission } from '@backstage/plugin-permission-common';

if (isPermission(request.permission, agentgatewayPolicyReadPermission)) {
  // e.g. only allow members of the security team
}
```
