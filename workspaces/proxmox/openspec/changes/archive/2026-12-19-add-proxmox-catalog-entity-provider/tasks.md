# Tasks

All commands run from `workspaces/proxmox`.

## 1. Shared node library

- [x] 1.1 Create `plugins/proxmox-node` (`@backstage-community/plugin-proxmox-node`, role `node-library`, `pluginId: proxmox`) with `yarn new`, with Apache headers and a README stub; verify `yarn install` succeeds and the package is listed by `yarn workspaces list`
- [x] 1.2 Move `src/connections/*` and `src/client/{ProxmoxClient,errors}.ts` with their tests from `plugins/proxmox-backend` into the library, declare `undici`, `zod`, `@backstage/config` and `@backstage/errors` as its dependencies, and move `__testUtils__/fakeProxmox.ts` behind a `./testUtils` entry point; verify `yarn test plugins/proxmox-node` passes
- [x] 1.3 Replace the hard-coded `PROXMOX_PLUGIN_ID` in `resolveProxmoxConnections` with a required `pluginId` option and extend its tests with a connection and an auth entry scoped to `catalog`; verify the tests show each consumer only gets its own entries
- [x] 1.4 Export the public API from `src/index.ts` with `@public` tags (design decision 1) and move the `proxmox.connections` schema into the library's `config.d.ts` with `configSchema` in its `package.json`; verify `yarn build:api-reports` produces `plugins/proxmox-node/report.api.md` without warnings
- [x] 1.5 Switch `plugins/proxmox-backend` to import from the library, pass `pluginId: 'proxmox'`, add the dependency and drop the moved files and the moved `config.d.ts` block; verify `yarn tsc:full` and `yarn test plugins/proxmox-backend` pass with no test changed in behavior
- [x] 1.6 Write the library README (what it is, that it is consumed by the two backend packages) and add changesets: minor for the new library, patch for the backend; verify `yarn changeset status` lists both

## 2. Catalog module: configuration and entity mapping

- [x] 2.1 Create `plugins/catalog-backend-module-proxmox` (`@backstage-community/plugin-catalog-backend-module-proxmox`, role `backend-plugin-module`, `pluginId: catalog`) with `yarn new` and add its dependencies; verify `yarn install` and `yarn tsc` succeed
- [x] 2.2 Implement reading `catalog.providers.proxmox` (four booleans defaulting to `false`, `owner` defaulting to `unknown`, optional `schedule` with the default from design decision 3) and declare it in the module's `config.d.ts`; verify unit tests cover absent block, partial block, non-boolean value throwing with the key name, and the default schedule
- [x] 2.3 Implement the pure mapping from a connection plus `/cluster/resources` entries to `Resource` entities (design decision 6): types, names including the over-long case, titles, annotations, links, tags, `template` tag, owner, and the `dependsOn` parent rule; verify table-driven tests cover every scenario of the spec requirements on representation, names, origin, parents, owner and tags, and that each produced entity passes the catalog model's entity validators
- [x] 2.4 Verify determinism with a test that maps the same inventory twice in different input order, and with changed `status`/`cpu`/`mem` values, and gets deep-equal output

## 3. Catalog module: provider and wiring

- [x] 3.1 Implement the per-connection entity provider (design decisions 4 and 5): one `GET /cluster/resources`, client-side type filter, `full` mutation, errors caught and logged redacted with the connection title; verify tests against the fake Proxmox show the applied mutation for a successful refresh, no mutation and a logged error for an unreachable instance and for rejected credentials, and no secret in the logged text
- [x] 3.2 Implement the module (`createBackendModule`, `moduleId: proxmox`): resolve connections with `pluginId: 'catalog'`, prefer `token` over `password`, register one provider and one scheduled task per connection, register nothing and log when no type is enabled or no connection resolves; verify with `startTestBackend` tests that cover two connections, a connection scoped to `proxmox` only, nothing enabled (no fetch performed), and no connection
- [x] 3.3 Test that disabling a type leaves its entities out of the next full mutation, and that one failing connection does not prevent the other's mutation; verify both tests pass
- [x] 3.4 Confirm how the locked `@backstage/plugin-catalog-backend` treats entities of a provider that is no longer registered and whether `catalog.orphanProviderStrategy` applies; record the finding in the module README's "Removing a connection" section
- [x] 3.5 Write the module README: installation (`backend.add`), the configuration block with every option and its default, the entity model table, annotations, required Proxmox permissions (`PVEAuditor`), separate credentials via `match.plugins: [catalog]`, and one connection per cluster; add a minor changeset; verify `yarn build:api-reports` produces the module's report and `yarn prettier --check` passes on the new files

## 4. Dev setup and integration

- [x] 4.1 Add the module to `plugins/proxmox-backend/dev/index.ts` and enable all four types in the workspace `app-config.yaml`; verify `yarn start` boots without a connection and logs that no Proxmox connection is available for catalog ingestion
- [x] 4.2 Update the workspace `README.md` (and `pve8`/`pve9` READMEs where they describe the dev setup) to mention catalog ingestion; verify the documented steps match the config keys
- [x] 4.3 Run against a real instance from `app-config.local.yaml`: verify instance, node, VM and container entities appear in the dev catalog with correct relations and working links, that setting one type to `false` removes its entities after a restart, and that a wrong secret logs a redacted error while existing entities stay
- [x] 4.4 Run `yarn tsc:full`, `yarn lint:all`, `yarn build:knip-reports` and the tests of the three packages; verify all pass and no undeclared or unused dependency is reported

## 5. Tag selection for virtual machines and containers

- [x] 5.1 Let `vms` and `containers` accept a list of tags next to a boolean (design decision 8): read and validate the list, treat an empty list as `false`, keep `instances` and `nodes` boolean, and update `config.d.ts`; verify config tests cover lists, the empty list, invalid entries and a list on `instances`/`nodes` failing with the key name
- [x] 5.2 Filter guests in the mapping by overlap between the configured tags and the entity tags; verify tests cover one overlapping tag, case differences, per-type selection, `template`, untagged guests and unfiltered parents, plus a module test with a tag list
- [x] 5.3 Document tag selection in the module README and verify against a real instance that `vms: [prod]` ingests only the VM tagged `prod`

## Workflow follow-up

- Archive the change once reviewed; archiving creates `openspec/specs/proxmox/catalog-entities/spec.md`.
