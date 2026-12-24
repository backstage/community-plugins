# Tasks

All commands run from `workspaces/proxmox`.

## 1. Common package

- [x] 1.1 Add `proxmoxInventoryReadPermission` and the `proxmoxPermissions` list (design decision 1), with `@backstage/plugin-permission-common` as a dependency; verify `yarn tsc` passes
- [x] 1.2 Add the inventory types (`ProxmoxInventory`, instance, node and guest entries with `instance`, `connectionTitle`, `entityRefs` and the per-instance `error`) and add `entityRefs` to the details types; verify `yarn build:api-reports:only plugins/proxmox-common` reports no warnings
- [x] 1.3 Document the permission in the common README and add a minor changeset; verify `yarn changeset status` lists the package

## 2. Backend inventory API

- [x] 2.1 Add `getDetailsOf(target)` to `ProxmoxDetailsService` and make `getDetails` use it (design decision 4); verify the existing service and router tests pass unchanged
- [x] 2.2 Implement the pure matching of catalog entities to inventory resources (design decision 5); verify table-driven tests cover an ingested guest, two entities for one guest, a node entity, an instance entity, `vmid` winning over `node`, an instance given as title, and an entity without instance annotation with one and with two connections
- [x] 2.3 Implement `ProxmoxInventoryService.getInventory` (design decision 3); verify tests with the fake Proxmox cover two connections, a cluster and a standalone node, an offline node without figures, no connection, one unreachable connection, rejected credentials without the secret in the response, that only `GET` requests are sent, and a failing catalog query
- [x] 2.4 Add the permission guard and the four inventory routes, and register the permission (design decision 2); verify `supertest` tests cover allow and deny on every inventory route with no Proxmox request on deny, unauthenticated requests, details of a guest without an entity, unknown instance, unknown guest, that the entity details route still answers when the permission is denied, and that the started plugin lists the permission in its permission metadata
- [x] 2.5 Document the inventory API, the permission and an example policy rule in the backend README and add a minor changeset; verify `yarn build:api-reports:only plugins/proxmox-backend` and `yarn build:knip-reports` report nothing for the backend

## 3. Frontend foundation

- [x] 3.1 Extend `ProxmoxApi` and its client with `getInventory`, `getInstanceDetails`, `getNodeDetails` and `getGuestDetails`; verify client tests cover the request URLs (including an instance with a port) and a not-allowed response surfacing with its message
- [x] 3.2 Extract `usePolledValue` from `useProxmoxDetails` and add `useProxmoxInventory` (design decision 7); verify the existing hook tests pass and a new test covers that a refresh keeps the previous inventory
- [x] 3.3 Implement `filterGuests`, `filterNodes` and `deriveFilterOptions`; verify unit tests cover every scenario of the spec requirement "Lists can be filtered" that does not involve the URL, plus an empty inventory
- [x] 3.4 Implement `useInventoryFilters` on the URL query; verify tests cover reading filters from a URL, several values of one filter, clearing, and that changing a filter updates the URL

## 4. Frontend page

- [x] 4.1 Add the page extension with route ref, title and icon, the nested routes, the tabs and the permission check (design decision 6); verify tests cover the redirect to the guests view, switching views, and that a denied permission shows the message and calls no API method
- [x] 4.2 Build the instances, nodes and guests tables with sorting and pagination; verify tests cover the columns of each view from the spec, a template marker, sorting by memory across instances, pagination of a long list, and the "no instance configured" state
- [x] 4.3 Build the filter bar and wire it to the tables; verify tests cover combining status and tag, the node options following the selected instance, the text search, the "n of m" count, the empty result with "Clear filters", and that filters survive a refresh
- [x] 4.4 Show entity links and the "not in catalog" marker in the lists, and the per-instance failure and catalog notices; verify tests cover one, two and no entities, one failing instance next to a working one, and a failing inventory request with a retry that recovers
- [x] 4.5 Build the three detail pages reusing the existing detail components, with breadcrumb, external link, refresh, entity links and inventory links from node and instance tables (design decision 8); verify tests cover a guest without an entity, a node whose guest rows link to guest pages, an instance whose node rows link to node pages, a direct link, and a guest that does not exist; verify the entity tab tests pass unchanged
- [x] 4.6 Document the page, its filters, the permission and how to disable or move the page in the frontend README and add a minor changeset; verify `yarn build:api-reports` passes for the workspace and the frontend knip report is empty

## 5. Integration

- [x] 5.1 Run `yarn start` against the `pve8` dev instance and check in the browser: the "Proxmox" navigation item; the three lists; each filter and a shared URL; sorting; a detail page of a guest, the node and the instance; links to ingested and hand-annotated entities; light and dark mode; no `App startup encountered warnings` block in the console
- [x] 5.2 Check failure and permission behaviour in the dev app: add a second connection with a wrong port and verify the other instance's resources and the notice are shown; start the dev backend with a policy that denies `proxmox.inventory.read` and verify the page shows the "not allowed" message, the inventory routes answer 403, and the entity card and tab still work
- [x] 5.3 Update the workspace `README.md`; run `yarn tsc:full`, `yarn lint:all`, `yarn build:knip-reports` and the tests of all five packages; verify all pass

## Workflow follow-up

- Archive the change once reviewed; archiving creates `openspec/specs/proxmox/inventory/spec.md` and `openspec/specs/proxmox/inventory-page/spec.md`.
