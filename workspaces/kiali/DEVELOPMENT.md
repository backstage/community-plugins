# Development Guide

## Introduction

This document provides an overview of how to set up and work with the development environment for this project.  
It describes how to run the application locally, how to prepare an OpenShift-based development environment, and important considerations to keep in mind when upgrading the Backstage version.

## Contents

- [Setting up the local development environment](#setting-up-the-local-development-environment)
- [Setting up the OpenShift development environment](#setting-up-the-openshift-development-environment)
- [Red Hat Developer Hub compatibility](#red-hat-developer-hub-compatibility)
- [Considerations when upgrading Backstage](#considerations-when-upgrading-backstage)

## Setting up the local development environment

This section describes how to run the project locally using the Backstage local model in the Kiali workspace.

1. Configure you `app-config.local.yaml` with kiali configuration

   ```yaml
   catalog:
     providers:
       # highlight-add-start
       kiali:
         # Required. Kiali endpoint
         url: ${KIALI_ENDPOINT}
         # Optional. Required by token authentication
         serviceAccountToken: ${KIALI_SERVICE_ACCOUNT_TOKEN}
         # Optional. defaults false
         skipTLSVerify: true
         # Optional. defaults kiali-token-Kubernetes
         tokenName: 'kiali-token-Kubernetes'
         # Optional
         caData: ${KIALI_CONFIG_CA_DATA}
         # Optional. Local path to CA file
         caFile: ''
         # Optional. Time in seconds that session is enabled, defaults to 1 minute.
         sessionTime: 60
         # highlight-add-end
   ```

2. Run Backstage with a Kiali API available on port **20001** (required by `app-config.yaml`):

   **Option A — mock API (fixtures, no cluster):** recommended for Playwright and local UI work without port-forward:

   ```bash
   yarn start:with-kiali-mock
   ```

   **Option B — real Kiali** (e.g. OpenShift/CRC): port-forward then start only Backstage:

   ```bash
   kubectl port-forward -n istio-system svc/kiali 20001:20001
   yarn start
   ```

   **Option C — real Kiali URL in config:**

   ```bash
   export KIALI_BASE_URL=https://kiali-istio-system.apps-crc.testing
   yarn start
   ```

   If you run `yarn start` without anything listening on `localhost:20001`, the Kiali plugin shows errors such as **Could not fetch auth info** (empty response from the Kiali API).

   The mock on port 20001 reuses `plugins/kiali/dev/__fixtures__` but **normalizes** them to the current Kiali API shape (`objectGVK` on Istio references, `resources` map for Istio config, `api/clusters/metrics` for overview metrics). Empty Istio lists or `objectGVK` TypeErrors usually mean the mock is not running or you are hitting a real Kiali with a different API version.

3. If the catalog shows **Could not fetch catalog entities** and `/kiali` also fails:
   - Confirm the **backend** is up: `POST http://localhost:7007/api/kiali/status` with body `{"provider":"Kubernetes"}` and a Backstage identity token (`Authorization: Bearer …`, e.g. after signing in as guest). Unauthenticated calls receive 401.
   - After switching Node.js versions, rebuild native modules:

     ```bash
     npm rebuild better-sqlite3
     ```

   - Use **http://localhost:3000** for the app unless you override `app.baseUrl`. If you use another port (e.g. 3001), ensure `backend.cors.origin` in `app-config.yaml` includes that origin.

## Configure auth

### Token authentication

1. Set the parameters in app-config.local.yaml

   ```yaml
   catalog:
     providers:
       # highlight-add-start
       kiali:
         # Required. Kiali endpoint
         url: ${KIALI_ENDPOINT}
         # Optional. Required by token authentication
         serviceAccountToken: ${KIALI_SERVICE_ACCOUNT_TOKEN}
         # Optional. defaults false
         skipTLSVerify: true
         # Optional
   ```

2. To get `KIALI_SERVICE_ACCOUNT_TOKEN` create your service account and create the token

   ```bash
   kubectl create token $KIALI_SERVICE_ACCOUNT
   ```

   or if you installed kiali with the operator then execute

   ```bash
   export KIALI_SERVICE_ACCOUNT_TOKEN=$(kubectl describe secret $(kubectl get secret -n istio-system | grep kiali-service-account-token | cut -d" " -f1) -n istio-system | grep token: | cut -d ":" -f2 | sed 's/^ *//')
   ```

## Setting up the OpenShift development environment

The Kiali plugin is also published in the [Red Hat plugin exports overlay](https://github.com/redhat-developer/rhdh-plugin-export-overlays). Test against OpenShift when you can; the fastest loop is [rhdh-local](https://github.com/redhat-developer/rhdh-local).

### RHDH version

Use **RHDH 2.1** (Backstage 1.54.x) for the new frontend system (`./alpha`). In `rhdh-local/.env`, set:

```bash
RHDH_IMAGE=quay.io/rhdh-community/rhdh:2.1.0
```

The frontend package exports `./alpha` as a `@backstage/FrontendPlugin` feature. It registers the standalone page plus the catalog tab (`EntityKialiContent`) and the traffic graph card (`EntityKialiGraphCard`) as extensions, so new-frontend apps (RHDH 2.1+) get them without extra mount-point configuration. Legacy app integrations that import `KialiPage` from the main entry still work unchanged.

### Export dynamic plugins

From this repository (workspace install first):

```bash
cd workspaces/kiali
yarn install

cd plugins/kiali
rm -rf dist-dynamic
npx @red-hat-developer-hub/cli@2.1.0 plugin export

cd ../kiali-backend
rm -rf dist-dynamic
npx @red-hat-developer-hub/cli@2.1.0 plugin export
```

Create rhdh-local directories if needed, then copy artifacts (replace the target folder after each export). The paths below are relative to the workspace root, so return there first:

```bash
cd ../..

mkdir -p ~/dev/rhdh-local/local-plugins/kiali-frontend
mkdir -p ~/dev/rhdh-local/local-plugins/kiali-backend

rm -rf ~/dev/rhdh-local/local-plugins/kiali-frontend
cp -a plugins/kiali/dist-dynamic ~/dev/rhdh-local/local-plugins/kiali-frontend

rm -rf ~/dev/rhdh-local/local-plugins/kiali-backend
cp -a plugins/kiali-backend/dist-dynamic ~/dev/rhdh-local/local-plugins/kiali-backend
```

In `mf-manifest.json`, the `./alpha` expose should list large PatternFly CSS assets (~4MB). If only a small CSS chunk is listed, PatternFly base styles were tree-shaken from the export; ensure `alpha.tsx` and `Router.tsx` import PatternFly CSS before exporting.

### Kiali backend URL (rhdh-local)

In `rhdh-local/configs/app-config/app-config.local.yaml`:

```yaml
kiali:
  providers:
    - name: Kubernetes
      # Base URL only; omit a trailing /kiali unless your install serves the API there
      url: 'http://localhost:3001/'
      skipTLSVerify: true
```

Use a cluster URL when testing against CRC/OpenShift (for example `https://kiali-istio-system.apps-crc.testing`).

### Dynamic plugins override (RHDH 2.1)

In `rhdh-local/configs/dynamic-plugins/dynamic-plugins.override.yaml`:

- Put **frontend** `pluginConfig` (routes) on **`kiali-frontend`**, not on the backend package.
- The catalog tab and traffic graph card are registered by the plugin itself; no `mountPoints` entry is needed for them.
- Enable **guest auth** when using this override (RHDH 2+ does not bundle it in the image).
- Set **`forceDownload: true`** on local Kiali packages so the installer recopies `local-plugins/` instead of skipping.

```yaml
includes:
  - dynamic-plugins.default.yaml

plugins:
  - package: ref://backstage-plugin-auth-backend-module-guest-provider
    enabled: true

  - package: ./local-plugins/kiali-frontend
    disabled: false
    forceDownload: true
    pluginConfig:
      dynamicPlugins:
        frontend:
          backstage-community.plugin-kiali:
            dynamicRoutes:
              - path: /kiali

  - package: ./local-plugins/kiali-backend
    disabled: false
    forceDownload: true
```

After changing `local-plugins/` or the override, reinstall plugins (Docker example):

```bash
cd ~/dev/rhdh-local
docker compose run --rm install-dynamic-plugins
docker compose up -d rhdh
```

Prefer `docker compose up -d` (without naming a service) after plugin changes: Compose runs `install-dynamic-plugins` to completion, then starts `rhdh`.

Do **not** use only `docker compose start rhdh` after refreshing plugins. `rhdh` depends on `install-dynamic-plugins` with `service_completed_successfully`; if the installer has not finished in the current Compose project state, you may see **missing dependency install-dynamic-plugins**.

Use `podman compose` instead of `docker compose` if that is your runtime, but use one CLI consistently (do not mix `podman compose` with the Docker socket unless Docker is actually running).

### CRC / host networking (optional)

To let containers reach Kiali on CRC, add `network_mode: host` to the `rhdh` service in `rhdh-local/compose.yaml` (see rhdh-local docs).

### Debugging

```bash
docker logs rhdh-plugins-installer
docker logs rhdh
docker compose ps
```

Open http://localhost:7007/ and hard-refresh the browser after plugin reinstall.

## Red Hat Developer Hub compatibility

This workspace tracks the Backstage version bundled with [Red Hat Developer Hub (RHDH)](https://developers.redhat.com/products/rhdh). The canonical compatibility matrix for all dynamic plugins is maintained in [rhdh-plugin-export-overlays](https://github.com/redhat-developer/rhdh-plugin-export-overlays?tab=readme-ov-file#backstage-compatibility).

| RHDH version | Backstage version | Kiali workspace status     |
| ------------ | ----------------- | -------------------------- |
| 1.9          | 1.45.3            | Previous baseline          |
| 1.10         | 1.49.4            | Previous baseline          |
| ~1.11        | 1.52.0            | Previous baseline          |
| 2.1          | 1.54.x            | Current target (`./alpha`) |

When validating changes for RHDH 2.1, use [rhdh-local](https://github.com/redhat-developer/rhdh-local) with `RHDH_IMAGE=quay.io/rhdh-community/rhdh:2.1.0` and export with `npx @red-hat-developer-hub/cli@2.1.0 plugin export`.

Older RHDH releases that load the legacy `KialiPage` export remain supported for app-style integrations; NFS features require RHDH 2.1+.

After merging a Backstage bump, open a PR in [rhdh-plugin-export-overlays](https://github.com/redhat-developer/rhdh-plugin-export-overlays) to update `workspaces/kiali/source.json` with the new commit and `repo-backstage-version`.

## Considerations when upgrading backstage

Before upgrading, it is important to [check the compatibility](https://github.com/redhat-developer/rhdh-plugin-export-overlays?tab=readme-ov-file#backstage-compatibility) with the RHDH version.

Once checked, follow the steps:

```bash
# 1. Run the version bump (use the target Backstage version for your RHDH release)
cd workspaces/kiali
yarn backstage-cli versions:bump --release 1.54.9

# 2. Clean duplicate dependencies
yarn dedupe

# 3. Review generated changes
git diff

# 4. Test
yarn start
```

Verify e2e tests pass with the following commands (Playwright waits for the Kiali mock, a healthy backend (`/api/catalog/entities`), then the frontend — see `playwright.config.ts`). The workspace `package.json` must list `better-sqlite3` under `dependenciesMeta.built` so CI runs native builds (same as other Backstage workspaces).

```bash
yarn install
yarn test:e2e
```

Extended smoke (health failures, standalone list drawers, namespace filter): `packages/app/e2e-tests/kiali-health-and-drawers.test.ts`. Playwright sets `KIALI_E2E_PATCH_HEALTH=1` so the mock marks `ratings-v1` unavailable for failure indicators.

To run only the mock Kiali server (e.g. while debugging): `yarn e2e:mock-kiali`.

Or, in interactive mode:

```bash
yarn playwright test --ui
```
