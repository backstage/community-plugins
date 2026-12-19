# Tasks

All commands run from `workspaces/proxmox`.

## 1. Common package

- [x] 1.1 Create `plugins/proxmox-common` (`@backstage-community/plugin-proxmox-common`, role `common-library`, `pluginId: proxmox`) with `yarn new`; verify `yarn install` succeeds and `yarn workspaces list` shows it
- [x] 1.2 Add the three annotation name constants and the response types of design decision 3 (a union on `type`, common fields, guest, node and instance shapes) with `@public` tags and a README; verify `yarn tsc` passes and `yarn build:api-reports:only plugins/proxmox-common` writes a report without warnings
- [x] 1.3 Make the catalog module import the annotation names from the common package instead of defining them; verify `yarn test plugins/catalog-backend-module-proxmox` passes unchanged
- [x] 1.4 Add a minor changeset for the common package and a patch changeset for the catalog module; verify `yarn changeset status` lists both

## 2. Backend endpoint

- [x] 2.1 Implement the pure annotation resolution of design decision 2 in `plugins/proxmox-backend`; verify table-driven tests cover guest, node, instance, no annotations, invalid `vmid`, and that an annotated node is ignored for a guest
- [x] 2.2 Implement reading guest details (inventory lookup, then status and configuration) against `ProxmoxClient`; verify tests with the fake Proxmox cover a running VM, a stopped container, a template, a migrated guest and a missing guest
- [x] 2.3 Implement reading node details and instance details; verify tests cover an online node with guests, an offline node, an unknown node, a standalone instance and a cluster
- [x] 2.4 Add the HTTP router with `GET /entities/:kind/:namespace/:name/details` (design decisions 1 and 5), re-adding `express`, `express-promise-router`, `@backstage/plugin-catalog-node` and the common package; verify `startTestBackend` + `supertest` tests cover success for an ingested and a hand-annotated entity, unauthenticated, entity not returned by the catalog (and no Proxmox request made), no annotations, several connections without `instance`, unknown instance, and a Proxmox 401 whose response contains no secret
- [x] 2.5 Document the endpoint, the annotations and the required Proxmox permissions in the backend README and add a minor changeset; verify `yarn build:api-reports:only plugins/proxmox-backend` and `yarn build:knip-reports` report nothing for the backend

## 3. Frontend foundation

- [x] 3.1 Remove the scaffold (`PageBlueprint`, `routes.ts`, `TodoPage`, `TodoList` and their tests) and replace `@backstage/core-components` and `@backstage/theme` with `@backstage/plugin-catalog-react`, `@backstage/catalog-model`, `@backstage/errors` and the common package; verify `yarn tsc` passes and `grep -r "@material-ui\|@mui\|core-components" plugins/proxmox/src` finds nothing
- [x] 3.2 Add `proxmoxApiRef`, its client and the `ApiBlueprint` extension; verify client tests cover a successful response, the request URL for an entity ref, and a backend error surfacing with its message
- [x] 3.3 Add `format.ts` and `guestConfig.ts` (design decision 7); verify unit tests cover binary units, percentages, durations, missing values, and parsing of VM disks, container mount points and network devices from realistic configuration records
- [x] 3.4 Add `useProxmoxDetails` with keep-last-value, manual refresh and 30-second polling while visible; verify tests with fake timers cover first load, refresh keeping the previous value, an error followed by a successful retry, and no polling while hidden

## 4. Frontend views

- [x] 4.1 Build the shared pieces (`StatusTag`, `UsageValue`, `KeyValueList`, `RefreshButton`) and the loading and error states from Backstage UI components; verify component tests render each state and that an error shows the backend message
- [x] 4.2 Build `ProxmoxCard` for guest, node and instance; verify tests cover every scenario of the spec requirement "The card summarizes the object"
- [x] 4.3 Build `ProxmoxContent` for guests: status and usage, general settings, disks or mount points, network devices, and the complete configuration table; verify tests cover a VM with two disks and one network device, a template, and that an unknown configuration key is listed
- [x] 4.4 Build `ProxmoxContent` for nodes and instances; verify tests cover a node's guest table, an offline node showing unavailable values instead of zero, and a cluster with three nodes
- [x] 4.5 Add the `EntityCardBlueprint` and `EntityContentBlueprint` extensions with the annotation filter, tag `proxmoxPlugin` as `@public`; verify with `createExtensionTester` that both render for an ingested `Resource` and a hand-annotated `Component` and are absent for an entity without annotations, and that the smoke test imports the plugin from the package entry
- [x] 4.6 Rewrite the frontend README (installation, the annotations and how to annotate an own entity, what each view shows, how to disable or regroup the extensions, that the full guest configuration is visible to everyone who may read the entity) and add a minor changeset; verify `yarn build:api-reports` now passes for the whole workspace and the frontend knip report is empty

## 5. Dev setup and integration

- [x] 5.1 Add `examples/proxmox-entities/annotated.yaml` (a `Component` with only `proxmox.com/vmid`, a `Resource` with only `proxmox.com/node`) and register it in `app-config.yaml`; verify both entities appear in the dev catalog
- [x] 5.2 Run `yarn start` against the `pve8` dev instance and check in the browser: card and tab for an ingested instance, node, VM and container and for both hand-annotated entities; refresh works; light and dark mode; no `App startup encountered warnings` block in the console
- [x] 5.3 Check the failure views in the dev app: an entity whose `vmid` does not exist, and the backend stopped; verify each shows its message in place and the rest of the entity page keeps working
- [x] 5.4 Update the workspace `README.md` to describe the frontend plugin and the common package; run `yarn tsc:full`, `yarn lint:all`, `yarn build:knip-reports` and the tests of all five packages; verify all pass

## Workflow follow-up

- Archive the change once reviewed; archiving creates `openspec/specs/proxmox/entity-details/spec.md` and `openspec/specs/proxmox/entity-views/spec.md`.
