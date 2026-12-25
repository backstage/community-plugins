# agentgateway workspace

Guidance for coding agents working in `workspaces/agentgateway`. Read the repository's [AGENTS.md](../../AGENTS.md) first: it covers commands, copyright headers, changesets, sign-offs and pull requests. This file only adds what is specific to this workspace.

## What this is

Backstage plugins that show what [agentgateway](https://agentgateway.dev) serves: MCP servers, A2A agents, LLM providers, gateways, and the tool access that policies declare. agentgateway is configured with Kubernetes resources, and these plugins only read them.

```
Kubernetes API → agentgateway-backend → /api/agentgateway → agentgateway (page, entity tab, card)
                                                          → catalog module → Software Catalog
```

| Package (`plugins/`)                  | Role                                                                | Start reading at                          |
| ------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------- |
| `agentgateway-common`                 | Shared model, permissions, annotation and entity name helpers       | `src/types/model.ts`                      |
| `agentgateway-backend`                | Reads clusters, turns resources into the model, serves the HTTP API | `src/services/mapper.ts`, `src/router.ts` |
| `catalog-backend-module-agentgateway` | Turns the model into catalog entities. Has no Kubernetes access     | `src/transform.ts`                        |
| `agentgateway`                        | Frontend plugin, for the new frontend system                        | `src/plugin.tsx`, `src/components/`       |

`yarn start` runs the `dev/` folders of the frontend and backend plugin, which also load the catalog. There is no `packages/app`; keep it that way. The dev backend mocks sign-in and allows everything, so check permissions in `router.test.ts`. Configuration, API endpoints, RBAC and entity mapping are documented in each plugin's README.

## Commands

Run these from this directory. All of them must pass before you commit:

```sh
yarn test plugins/agentgateway-backend   # tests of one package; prefix with CI=1 to turn off watch mode
yarn tsc:full
yarn lint:all
yarn prettier:check
yarn build:api-reports                   # commit changes to report.api.md
yarn fix --publish --check               # package metadata that a release needs
```

On Windows, `yarn fix --publish` writes backslashes into `repository.directory`, and the check only accepts those. Keep forward slashes, as CI on Linux expects, and ignore that one failure.

To see changes in the browser, follow "Getting started" in the [README](./README.md). `yarn start` uses the **current kubeconfig context**. Check it with `kubectl config current-context`, and only apply the files in `examples/kubernetes` to a development cluster.

## Rules that must not break

- **Read-only.** The backend only lists Kubernetes resources. Don't add writes, and never read Secrets. If you need another resource, add it to the RBAC section of the backend README. The plugin must keep working when optional permissions are missing.
- **Policy expressions are protected.** Every endpoint except `/health` checks `agentgateway.read`. CEL expressions are only returned with `agentgateway.policy.read`; `redactBackend` in `router.ts` removes them otherwise. A new endpoint or field must not leak them, and the UI must handle empty `expressions`.
- **An outage must not delete catalog entities.** `AgentgatewayService` keeps the last good snapshot when a cluster fails. If a cluster was never read since startup (no `lastSuccessAt`), the entity provider sends a delta without removals instead of a full mutation.
- **Entity names are stable identifiers.** Build them with `agentgatewayEntityName`, and link resources and entities with the `agentgateway.dev/resource` annotation helpers. Don't build either string by hand: a changed name breaks existing links.
- **Don't claim more than was checked.** A backend's `healthy` status means that the controller accepted its configuration, so the UI says "Accepted". Only gateways are called "Healthy", because their status includes the proxy pods. Access rules are what policies _declare_, not what a caller can do.

## agentgateway details that are easy to get wrong

- Resources use `agentgateway.dev/v1alpha1`. Gateways count only if their GatewayClass uses the controller `agentgateway.dev/agentgateway`.
- `Accepted: True` can still be a problem. A reason such as `PartiallyValid` (for example a missing API key Secret) means degraded. Use `healthFromConditions`.
- MCP targets are either `static` (a host) or a `selector` that matches Services by labels. A Service only counts if its port has an MCP `appProtocol`.
- With several MCP targets, clients see tools as `<target>_<tool>`, but policies match the original tool name.
- `failureMode` defaults to `FailClosed`: one unavailable target fails the whole MCP session.

Check behavior against the [agentgateway docs](https://agentgateway.dev/docs/) or a running gateway instead of guessing.

## Frontend conventions

- Use `@backstage/ui` components and `--bui-*` design tokens, not Material UI. Icons come from `@remixicon/react`. Reuse the helpers in `components/shared.tsx` before adding new ones.
- Styles that components can't express go in `components/styles.module.css`.
- Owners come from Kubernetes labels and can be invalid entity references. Use `OwnerLink`, because `EntityRefLink` throws on them.
- Check UI changes in the dark and light themes and in a window about 900px wide. Status needs text, not only color.

## Tests

- `agentgateway-backend/src/__fixtures__/demo-cluster.json` holds Kubernetes resources as the API returns them. `overview.json` is the mapped result, and exists twice: in the frontend plugin and in the catalog module. When the model changes, update both copies and keep them identical.
- Backend tests replace `KubernetesFetcher` with a fake. No test may need a cluster or the network.
- The traffic map lays itself out asynchronously, so use `findBy*` queries for its content. `setupTests.ts` has the SVG stub that it needs.

## Pull requests

- Keep generated keys, tokens and `*.local.yaml` files out of commits. `*.local.yaml` is ignored by git.
- Update the plugin README when you change configuration, permissions, endpoints or RBAC.
- Follow the [Backstage AI policy](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md#ai-use-policy-and-guidelines): the author must understand and have tested the change, and a largely AI-generated pull request must say so in its description.
- Only push, open pull requests or post comments when the person you work for asks you to.
