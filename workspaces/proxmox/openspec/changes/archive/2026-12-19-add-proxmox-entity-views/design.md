# Design

## Context

See `proposal.md` — Why. What shapes the approach, as observed in the workspace (`backstage.json` 1.58.0, `@backstage/ui` 0.20.1, `@backstage/plugin-catalog-react` 4.1.0):

- `plugins/proxmox` is the unchanged `backstage-cli new` scaffold: one `PageBlueprint` at `/proxmox` rendering `TodoPage`/`TodoList`, a `rootRouteRef`, and tests for those. It already is a new-frontend-system plugin with a default export, and its dev app (`dev/index.tsx`) already installs the catalog plugin. Its `proxmoxPlugin` has no release tag, which is why `yarn build:api-reports` fails for the workspace.
- `plugins/proxmox-backend` registers actions only. It declares no HTTP router; the `/api/proxmox/.backstage/actions/...` routes come from the actions registry. Its `get-vm` and `get-container` actions already read status and configuration, through `ProxmoxClient` from `plugin-proxmox-node`.
- The catalog module writes `proxmox.com/instance` (host and port), `proxmox.com/node` and `proxmox.com/vmid`, with the names defined in its own `entities.ts`.
- `DefaultProxmoxConnectionsService.find` already selects a connection by title or host, uses the only connection when no selector is given, and fails with a list of titles when several exist.
- `EntityCardBlueprint` and `EntityContentBlueprint` come from `@backstage/plugin-catalog-react/alpha`; both take a `filter` that may be a function of the entity.
- `@backstage/ui` exports what the views need: `Card`, `CardHeader`, `CardBody`, `Table`/`useTable`, `Tag`, `Text`, `Flex`, `Grid`, `Skeleton`, `Alert`, `ButtonIcon`, `Link`, `Accordion`.

## Goals / Non-Goals

**Goals:**

- One request per view that returns everything the view needs, so the frontend holds no Proxmox knowledge beyond presentation.
- Access to Proxmox data that is exactly as wide as access to the entity.
- The same result for an ingested `Resource` and for a hand-annotated entity.

**Non-Goals:**

- Acting on the object from the entity page (start, stop, snapshot). The actions stay the way to change things.
- History or graphs of usage; only current values.
- Storage, backups, snapshots, tasks and firewall of a guest.
- A standalone Proxmox page or navigation item.
- Legacy frontend system exports, Material UI, and `@backstage/core-components`.
- Translations and analytics events.
- Caching on the backend, and a Backstage permission of its own for the endpoint.

## Decisions

### 1. The endpoint is addressed by entity, not by Proxmox object

`GET /api/proxmox/entities/:kind/:namespace/:name/details`, user credentials required. The handler:

1. reads the caller's credentials (`httpAuth.credentials(req, { allow: ['user'] })`);
2. loads the entity with `catalogServiceRef.getEntityByRef(ref, { credentials })` — a missing or forbidden entity is the same `NotFoundError`;
3. resolves the annotations to a target (decision 2);
4. reads from Proxmox (decision 3) and returns one JSON document.

Because the entity is the only input, a user cannot ask for VM 100 unless an entity they may read points at it, and no new permission is needed.

_Alternatives:_ routes addressed by instance/node/vmid (any signed-in user could enumerate guests; would need its own permission rules); invoking the existing actions from the browser (same exposure, no node or instance details, and the action API is not shaped for a UI).

### 2. Annotation resolution

A pure function `(annotations) → target`, shared by nothing else and tested on its own:

| Annotations present             | Target          |
| ------------------------------- | --------------- |
| `vmid` (valid positive integer) | guest `vmid`    |
| `node`, no `vmid`               | node            |
| `instance` only                 | instance        |
| none                            | `NotFoundError` |

The connection comes from `connections.find({ query: instance ? { url: instance } : {}, authMethods: ['token', 'password'] })`, which already implements host/title matching, the single-connection default and the "several connections" error. `NotFoundError` from it is rephrased to name the annotation.

For a guest, `GET /cluster/resources?type=vm` gives `type` (`qemu`/`lxc`), the current `node`, `name`, `template` and `tags`; the annotated node is not consulted. This is the one extra request that makes hand-written annotations need only a `vmid`.

### 3. What is read

| Target   | Requests                                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------------------------- |
| guest    | `/cluster/resources?type=vm`, then `/nodes/{node}/{qemu\|lxc}/{vmid}/status/current` and `.../config` in parallel |
| node     | `/cluster/resources` (node entry and its guests), then `/nodes/{node}/status` unless the node is offline          |
| instance | `/version`, `/cluster/status`, `/cluster/resources` in parallel                                                   |

The response is a discriminated union on `type` (`instance` \| `node` \| `vm` \| `container`). Common fields: `connectionTitle`, `instance` (host), `webUrl`. The guest `config` is passed through as a record without interpretation; usage figures are passed through as numbers and omitted when Proxmox does not report them. A failing `/nodes/{node}/status` for a node the inventory lists as online is an error; for an offline node it is skipped.

`webUrl` uses the same `#v1:0:=<path>` form as the catalog module's entity links.

### 4. A common package for the contract

`plugins/proxmox-common` (`@backstage-community/plugin-proxmox-common`, role `common-library`) holds the three annotation names and the response types. The backend builds the response against these types, the frontend consumes them, and the catalog module imports the annotation names instead of defining them. Frontend packages must not depend on `plugin-proxmox-node`, which pulls in `undici` and `fs`.

_Alternative:_ duplicating the types in the frontend — they would drift exactly where a mismatch is invisible until runtime.

### 5. Backend wiring

`plugin.ts` adds `coreServices.httpRouter`, `coreServices.httpAuth` and `catalogServiceRef` to the existing init and registers an `express-promise-router` with the one route. Thrown Backstage errors are turned into responses by the framework's error middleware; `proxmoxError` already maps Proxmox failures to them and redacts secrets. One `ProxmoxClient` per connection is created lazily and kept, as `clientFor` does for the actions, so password tickets are reused.

The dependencies removed as unused in the previous change (`express`, `express-promise-router`, `@backstage/plugin-catalog-node`, `supertest`, `@types/express`, `@types/supertest`) come back, now used.

### 6. Frontend extensions

All in `plugins/proxmox/src`, default export unchanged:

- `ApiBlueprint` for `proxmoxApiRef`: a client with `getEntityDetails(entityRef)`, built on `discoveryApiRef` and `fetchApiRef`; non-2xx responses become `ResponseError`.
- `EntityCardBlueprint` (`name: 'details'`) and `EntityContentBlueprint` (`name: 'details'`, `path: '/proxmox'`, `title: 'Proxmox'`, `group: 'operation'`), both with `filter: isProxmoxAvailable`, an exported function that checks for one of the three annotation names from the common package. The card has the type `info`, so it sits next to the catalog's "About" card.
- Both load their component lazily.

The `PageBlueprint`, `routes.ts`, `TodoPage` and `TodoList` are deleted. `proxmoxPlugin` gets `@public`, and the package its first API report.

### 7. Component structure

- `useProxmoxDetails(entity)` — fetches through the API, keeps the last value while reloading, exposes `{ value, error, loading, refresh }`, and polls every 30 seconds while the document is visible.
- `ProxmoxCard` and `ProxmoxContent` — each switches on `details.type` to a `Guest…`, `Node…` or `Instance…` component. Loading renders `Skeleton`, an error renders `Alert` with the backend's message and a retry. Cards use the catalog's `EntityInfoCard`, which is itself built from Backstage UI, so they match the catalog's own cards.
- Small shared pieces: `StatusTag` (maps `running`/`online` → success, `stopped`/`offline` → neutral or danger, anything else → warning), `UsageValue` (used / total / percent), `KeyValueList`, `RefreshButton`.
- `format.ts` — pure `formatBytes` (binary units), `formatPercent`, `formatDuration`.
- `guestConfig.ts` — pure parsing of the pass-through configuration for presentation: disks from `scsiN`/`virtioN`/`sataN`/`ideN`/`efidisk0`/`tpmstate0` and `rootfs`/`mpN`, network devices from `netN`, general settings from a fixed list of keys. Every key is additionally shown in the "All configuration" table, so nothing Proxmox reports is hidden by the parser.

Only `@backstage/ui` components and its CSS variables are used; no `makeStyles`, no MUI imports. `@backstage/core-components` and `@backstage/theme` leave `package.json`.

### 8. Dev setup

`examples/proxmox-entities/annotated.yaml` adds a `Component` with only `proxmox.com/vmid: "101"` and a `Resource` with `proxmox.com/node: pve`, both valid for the seeded `pve8`/`pve9` instance, and a `Component` whose `vmid` does not exist to show the failure view, registered in `app-config.yaml`. Together with the ingested entities they exercise all four targets and the "instance omitted" path in the dev app.

## Risks / Trade-offs

- [The endpoint uses the `proxmox` plugin's connection, which in many setups carries a privileged token for the actions] → The endpoint only issues `GET` requests; documented. A read-only token cannot be selected separately without a second plugin id, which is not worth a new concept now.
- [Every open entity page polls Proxmox every 30 seconds] → Three small requests at most per poll, paused while the tab is hidden; no polling for views that failed with a not-found error.
- [Guest configuration can contain sensitive values, such as cloud-init passwords (`cipassword`) or SSH keys] → Proxmox masks `cipassword` in its API. The README states that the complete configuration is shown to everyone who may read the entity.
- [`@backstage/ui` is pre-1.0 and its component API changes between releases] → Usage is confined to the small shared pieces of decision 7; component tests fail on a breaking upgrade.
- [Configuration keys the parser does not know (new Proxmox versions)] → They still appear in "All configuration".
- [An entity points at a guest on an instance the catalog user should not see] → Out of scope by design: access is catalog access (decision 1).

## Migration Plan

Additive for the backend. The frontend package loses its scaffold page at `/proxmox`; it was never released. To adopt: install the backend plugin (already required for the actions) and the frontend plugin. Rollback: remove the frontend plugin, or disable its two extensions in app-config.

## Open Questions

- Whether the "Proxmox" tab belongs in the `operation` group or another one. Adopters can change it with `config.group`; the default can be revisited without touching specs or tasks.
