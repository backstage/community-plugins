# Design

## Context

See `proposal.md` — Why. What shapes the approach, as observed in the workspace (`backstage.json` 1.58.0):

- The backend plugin already has an HTTP router (`src/service/router.ts`) with one route, and `ProxmoxDetailsService`, which resolves annotations to a target (`resolveProxmoxTarget`), selects the connection, keeps one `ProxmoxClient` per connection, and reads guest, node and instance details. Its three `…Details` methods are private and take a connected client plus a guest id or node name.
- `DefaultProxmoxConnectionsService` offers `find` (by title or host) and a list of the connections available to the plugin.
- The frontend plugin has `GuestDetails`, `NodeDetails` and `InstanceDetails`, which render from a `ProxmoxEntityDetails` value and do not depend on an entity; `useProxmoxDetails`, which is tied to an entity; and shared pieces (`StatusTag`, `KeyValueList`, `RefreshButton`, `DetailsError`, `DetailsSkeleton`, `format.ts`).
- The plugin has no page: the scaffold page at `/proxmox` was removed in the previous change, so the path is free.
- In this Backstage version `PageBlueprint` takes `path`, `title`, `icon` and `loader`; the app's navigation is built from the pages' title and icon. There is no separate navigation item blueprint in `@backstage/frontend-plugin-api`.
- `coreServices.permissions` and `coreServices.permissionsRegistry` exist in the backend; `@backstage/plugin-permission-react` offers `usePermission`; `mockServices.permissions` and the frontend test utils' permission mock exist for tests.
- `@backstage/ui` offers `Table` with `useTable` (client-side "complete" mode with pagination, sorting, search and filtering), `Tabs`, `Select`, `SearchField`, `HeaderPage`, `Alert` and `Skeleton`.
- No workspace package uses the permission framework yet.

## Goals / Non-Goals

**Goals:**

- One request that gives the page everything for all three lists, so filtering, sorting and paging are instant and consistent.
- A single permission that an adopter can deny to keep the inventory away from users who should only see what the catalog shows them.
- Detail pages that are the entity "Proxmox" tab without the entity, by reusing its backend reading and its components.

**Non-Goals:**

- Acting on resources from the page.
- Conditional or resource permissions (per instance, per node, per tag).
- Requiring the new permission for the entity views or the entity details API.
- Server-side filtering, sorting or paging; storage, pools, tasks, backups.
- Hiding the navigation item for users without the permission (see Risks).
- Translations and analytics events.

## Decisions

### 1. One basic permission, defined in the common package

`proxmoxInventoryReadPermission = createPermission({ name: 'proxmox.inventory.read', attributes: { action: 'read' } })` in `plugin-proxmox-common`, exported together with a `proxmoxPermissions` list. The backend registers it with `permissionsRegistry.addPermissions` and the frontend checks the same object, so the name cannot drift.

_Alternatives:_ a resource permission with conditions per instance — more power than asked for, and it would force filtering inside the aggregated response; reusing `catalog.entity.read` — defeats the point of a separate gate.

### 2. Backend routes

All under the existing router, all through one guard that takes user credentials (`httpAuth.credentials(req, { allow: ['user'] })`) and calls `permissions.authorize([{ permission }], { credentials })`, throwing `NotAllowedError` unless the result is `ALLOW`:

| Route                                             | Returns            |
| ------------------------------------------------- | ------------------ |
| `GET /inventory`                                  | `ProxmoxInventory` |
| `GET /inventory/instances/:instance`              | instance details   |
| `GET /inventory/instances/:instance/nodes/:node`  | node details       |
| `GET /inventory/instances/:instance/guests/:vmid` | guest details      |

`:instance` is the host and port of the connection, as in the `proxmox.com/instance` annotation and in the names of ingested entities; the connection title is not used in URLs because it may contain anything. The existing entity route is untouched and does not pass through the guard.

### 3. Reading the inventory

`ProxmoxInventoryService.getInventory(credentials)`:

1. For every connection, in parallel and each in its own `try`: `GET /cluster/resources`, `GET /version`, `GET /cluster/status` (the last one tolerated to fail, as in the instance details).
2. Build the instance summary, the node entries and the guest entries with the mapping functions that `ProxmoxDetailsService` already has (`nodeSummary`, `guestSummary`, extended by CPU, memory and uptime for guests, which `/cluster/resources` already returns).
3. A connection that throws becomes an instance entry with `error: { name, message }` from the existing `proxmoxError` mapping, and contributes no nodes or guests.

`ProxmoxInventory` is `{ instances, nodes, guests }`, flat, with every node and guest carrying `instance` (host) and `connectionTitle`. Flat lists are what the tables need; grouping is one `filter` away.

Up to three requests per connection per page load, no cache — consistent with the entity details API.

### 4. Details without an entity

`ProxmoxDetailsService` gets a second public entry, `getDetailsOf(target)`, which takes the `ProxmoxTarget` that `resolveProxmoxTarget` otherwise produces from annotations. `getDetails(annotations)` becomes `getDetailsOf(resolveProxmoxTarget(annotations))`. The inventory routes build the target from the URL. Result and errors are identical by construction.

### 5. Linking resources to catalog entities

One catalog query per inventory or details request, with the caller's credentials: entities that have any of the three annotations (`CATALOG_FILTER_EXISTS` on each, as three alternative filters), with `fields` limited to `kind`, `metadata.namespace`, `metadata.name` and `metadata.annotations`. A pure function indexes them by `(instance, kind of target, id)` using `resolveProxmoxTarget`, so the matching rules are exactly those of the entity views: `vmid` wins over `node`, and an entity without an instance annotation matches only when a single connection exists. An instance annotation given as a connection title is normalized to the host through the connections service. Each inventory entry and each details response gets `entityRefs: string[]`.

If the catalog query fails, the inventory is still returned, with empty `entityRefs` and a top-level `catalogError` message that the page shows as a notice. The catalog must not be able to take the inventory down.

_Alternative:_ the frontend querying the catalog itself — two round trips, and the matching rules duplicated in the browser.

### 6. Page and routes in the frontend

One `PageBlueprint` (`path: '/proxmox'`, `title: 'Proxmox'`, an icon, a `routeRef`), loading a component that owns nested routes:

| Path                                        | View                              |
| ------------------------------------------- | --------------------------------- |
| `/proxmox`                                  | redirects to `guests`             |
| `/proxmox/instances`, `/nodes`, `/guests`   | the three lists, switched by tabs |
| `/proxmox/instances/:instance`              | instance details                  |
| `/proxmox/instances/:instance/nodes/:node`  | node details                      |
| `/proxmox/instances/:instance/guests/:vmid` | guest details                     |

Nested routes inside one page, rather than `SubPageBlueprint`s, because the detail pages are not tabs and all views share the permission check and the loaded inventory.

The page component first evaluates `usePermission({ permission: proxmoxInventoryReadPermission })`. While that is pending it shows a skeleton; when denied it renders an `Alert` and mounts nothing else, so no inventory request is made.

### 7. Lists, filters and URL state

- `useProxmoxInventory()` — the inventory counterpart of `useProxmoxDetails`. The fetch-keep-poll logic of `useProxmoxDetails` moves into a generic `usePolledValue(fetcher)` that both use.
- Filtering is a pure function `filterGuests(guests, filters)` / `filterNodes(nodes, filters)`: AND across filters, OR within one filter's values, case-insensitive substring search. Filter options are derived from the unfiltered inventory (`deriveFilterOptions`), the node options narrowed by the selected instances.
- Filter state lives in the URL query (`instance`, `node`, `type`, `status`, `tag`, `q`, repeated keys for several values) through a small `useInventoryFilters` hook on `useSearchParams`. Sorting and the page number stay in component state.
- Tables use `Table` with `useTable` in complete mode, fed with the filtered rows; page size 20 with the built-in pagination.
- The filter bar uses `Select` (multiple selection) and `SearchField`, a "Clear filters" button, and a "n of m" count.
- The instance filter is labelled "Instance" and shows the cluster name next to the connection title where there is one, which is what the request calls the cluster filter.

### 8. Detail pages

A detail page loads through new API methods (`getInstanceDetails`, `getNodeDetails`, `getGuestDetails`) and renders the existing `InstanceDetails`, `NodeDetails` or `GuestDetails`, under a header with a breadcrumb back to the list, the "Open in Proxmox" link, the refresh control and the links to catalog entities (`EntityRefLink`). `NodeDetails` and `InstanceDetails` get an optional `linkTo` callback so their guest and node tables link to inventory detail pages here, and stay unlinked on the entity tab.

### 9. Dev setup and documentation

The dev backend uses the mock services, which allow every permission, so the page works out of the box. The READMEs document the permission, an example policy rule, and that without a policy everyone signed in can open the page.

## Risks / Trade-offs

- [The navigation item stays visible for users without the permission; they see the "not allowed" message after clicking] → Navigation is built from page extensions without a permission hook in this Backstage version. Documented; adopters can remove the item for everyone by disabling the page. Revisit when the framework offers conditional navigation.
- [A frontend check alone protects nothing] → The backend guard is the control; the frontend check only avoids a pointless request and gives a clear message. Tests cover the backend guard on every inventory route.
- [Large installations: thousands of guests in one response and in browser memory] → One `/cluster/resources` call per connection is what the Proxmox UI itself does; entries are small. Client-side paging keeps the DOM small. Server-side paging is a later change if needed.
- [Every open page polls all connections every 30 seconds] → Paused while the tab is hidden; a slow or dead connection is bounded by the client's request timeout and reported per instance.
- [The catalog query for entity links grows with the number of annotated entities] → Field-limited; a failure degrades to "no links" plus a notice.
- [Users who may open the page see guests whose catalog entities they may not read] → Intended: that is what the dedicated permission grants. Entity links are still limited to readable entities.
- [The inventory uses the `proxmox` plugin's connection, often a privileged token] → Only `GET` requests are issued; documented, as for the entity details API.

## Migration Plan

Additive. Adopters with a permission policy that denies by default must allow `proxmox.inventory.read` for the users who should see the page. Rollback: disable the `page:proxmox` extension; the backend routes stay guarded.

## Open Questions

- The icon of the navigation item: a generic server icon is planned; a Proxmox logo would need a licence check.
