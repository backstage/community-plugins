# Welcome to Argo CD plugin workspace

To start local ArgoCD with demo applications, run:

```sh
yarn install
yarn start:argocd
```

- **Requirements**: Minikube
- The [script](./scripts/start-argocd.sh) installs local ArgoCD pre-configured with demo applications. These applications are
  registered using [example entities](./examples/entities.yaml) defined within ArgoCD workspace.
  Script prints out ArgoCD credentials.

To configure ArgoCD application, add ArgoCD instance information in `app.config.yaml`.
For local development, you can use this configuration:

```
argocd:
  namespacedApps: true
  localDevelopment: true
  appLocatorMethods:
    - type: 'config'
      instances:
        - name: local
          url: https://localhost:53204
          username: ${ARGOCD_USERNAME}
          password: ${ARGOCD_PASSWORD}
```

### Full-stack local development / Playwright

```sh
yarn install
yarn start          # FE (dev/index.tsx) + argocd-dev-backend on :3000 / :7007
yarn test:e2e --project=en
```

Argo CD application payloads and Kubernetes rollouts are **fixture-backed** in `plugins/argocd-dev-backend` (no live Argo CD or cluster). Remaining fixture mocks are the same `dev/__data__` payloads previously used by `start:mock`.

For frontend-only UI work without the backend:

```sh
yarn start:mock
```

Ensure `:3000` and `:7007` are free before e2e / `--ui`.

`yarn start` always uses the fixture-backed `argocd-dev-backend`. To exercise a
live Argo CD instance (for example after `yarn start:argocd`), point
`@backstage-community/plugin-argocd-backend` at that instance via
`app-config.yaml` and run `yarn start:backstage`, which starts the frontend
plugin and the published backend (`backstage-cli repo start` with those two
packages named explicitly so the fixture `argocd-dev-backend` is not used).

## Actions API

The backend plugin registers actions with the [Backstage Actions API](./plugins/argocd-backend/README.md#actions-api), making ArgoCD resource creation available platform-wide, discoverable and invokable by any service, AI tools via MCP, and other plugins. See the [backend plugin README](./plugins/argocd-backend/README.md#actions-api) for details on available actions, input/output schemas, and usage examples.

## Links

Follow these links to learn more about this plugin:

1. [Frontend](./plugins/argocd/README.md)
2. [Backend](./plugins/argocd-backend/README.md)
3. [Common](./plugins/argocd-common/README.md)
