# Contributing — Argo CD frontend plugin

Developer guide for `@backstage-community/plugin-argocd`. For operator install and end-user configuration, see [README.md](./README.md).

## Prerequisites

- Node.js **22 or 24** (see workspace `engines` in the workspace root `package.json`)
- Yarn (this workspace has its own `yarn.lock` under `workspaces/argocd`)

## Development harness

### Full-stack (recommended for integration)

From the workspace root (`workspaces/argocd`):

```bash
yarn start          # NFS FE + argocd-dev-backend (foreach, same pattern as Tekton/RBAC)
```

Frontend talks to the fixture-backed backend on `:7007` (Argo CD application payloads + Kubernetes rollouts). No live Argo CD or cluster is required. Ensure `:3000` / `:7007` are free before `yarn test:e2e` / `--ui`.

### Frontend-only mocks (UI work)

```bash
yarn start:mock
# or
yarn workspace @backstage-community/plugin-argocd start:mock
```

Uses `dev/index.mock.tsx` with in-browser `MockArgoCDApiClient` / `MockKubernetesClient`. Prefer for fast UI iteration; Playwright CI does **not** use this entrypoint.

Legacy (pre-NFS) entrypoint:

```bash
yarn workspace @backstage-community/plugin-argocd start:legacy
```

Only one frontend `dev/` harness should run at a time on the default plugin port.

### Configuration notes

Full-stack fixtures live under `dev/__data__/` and are re-exported by `argocd-dev-backend`. Operator-facing config keys (`argocd.appLocatorMethods`, annotations, Kubernetes rollouts) are documented in [README.md](./README.md). Do not commit real credentials.

## Validation commands

From the workspace root (`workspaces/argocd`):

```bash
yarn workspace @backstage-community/plugin-argocd test
yarn workspace @backstage-community/plugin-argocd lint
yarn tsc
yarn test:e2e --project=en    # full-stack Playwright, one locale
```

## What automated tests cover

CI exercises:

- Plugin API factory and routable extensions (`ArgocdDeploymentLifecycle`, `ArgocdDeploymentSummary`)
- API clients (`ArgoCDApiClient`, `ArgoCDInstanceApiClient`)
- Hooks and utils used by the deployment lifecycle/summary UI
- Playwright e2e against NFS (`dev/index.tsx`) with **argocd-dev-backend** (fixture Argo CD + kubernetes data)

CI does **not** replace reading [Backstage release notes](https://github.com/backstage/backstage/releases) for the `@backstage/*` packages this plugin depends on. After a dependency bump, review those notes and decide whether additional validation is warranted.

Backend mount, permissions, and Actions API registration are covered by the [backend package tests](../argocd-backend/CONTRIBUTING.md).

## Optional manual smoke checklist

Use when you change frontend integration code or are reviewing a Backstage version bump:

1. Start the full-stack harness (`yarn start`) and open the plugin UI.
2. Confirm deployment lifecycle / summary surfaces render with fixture data.
3. Full catalog-entity + live Argo CD validation needs a real or overlay Argo CD instance — not a merge gate for every bump PR.

## Related packages

- [Argo CD backend plugin](../argocd-backend/CONTRIBUTING.md) — HTTP router, permissions, Actions API (separate `dev/` harness)
- `@internal/plugin-argocd-dev-backend` — fixture-backed e2e/dev backend (not published)
