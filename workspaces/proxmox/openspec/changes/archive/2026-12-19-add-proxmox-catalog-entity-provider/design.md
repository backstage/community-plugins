# Design

## Context

See `proposal.md` — Why. What shapes the approach, as observed in the workspace (`backstage.json` 1.58.0):

- `@backstage-community/plugin-proxmox-backend` is a `createBackendPlugin` with `pluginId: 'proxmox'` (`src/plugin.ts`). It has to be a plugin so its actions get the `proxmox:` namespace. An entity provider is registered through `catalogProcessingExtensionPoint`, which only a module of the `catalog` plugin can reach. The provider therefore cannot live in that plugin; the user chose a separate module package over a second export from the same package.
- Everything the provider needs already exists inside the backend plugin and is not exported: `src/connections/{proxmoxConnectionType,resolveConnections,ProxmoxConnectionsService}.ts` and `src/client/{ProxmoxClient,errors}.ts`. `src/index.ts` only exports the plugin.
- `resolveConnections.ts` hard-codes the consumer as `PROXMOX_PLUGIN_ID = 'proxmox'` when it evaluates `match.plugins` on connections and on auth entries.
- `ProxmoxClient` takes an injectable `fetchApi`; tests use `src/__testUtils__/fakeProxmox.ts`.
- `plugins/proxmox-backend/package.json` imports `undici` and `@backstage/config` without declaring them.
- The dev backend (`plugins/proxmox-backend/dev/index.ts`) already runs a real catalog, and the dev `app-config.yaml` allows the `Resource` kind.

## Goals / Non-Goals

**Goals:**

- One implementation of connection handling and API access, shared by the actions and the provider.
- A provider whose output is deterministic, so that an unchanged inventory causes no catalog writes.
- Failure isolation per Proxmox connection.

**Non-Goals:**

- Live data on entities: power state, CPU, memory, uptime. These change constantly and would rewrite entities on every refresh; they belong in a frontend card that queries Proxmox, not in the catalog.
- Storage, pools, networks, SDN and backup jobs as entities.
- Per-connection settings (different toggles, owner or schedule per instance). The block is global; it can become keyed later without breaking the flat form.
- Frontend changes in `@backstage-community/plugin-proxmox`.
- Deriving owner or system from Proxmox tags, pools or notes.

## Decisions

### 1. Three packages: backend plugin, catalog module, shared node library

```
plugins/proxmox-node                    @backstage-community/plugin-proxmox-node                   role: node-library, pluginId: proxmox
plugins/catalog-backend-module-proxmox  @backstage-community/plugin-catalog-backend-module-proxmox role: backend-plugin-module, pluginId: catalog
plugins/proxmox-backend                 (existing)                                                  depends on plugin-proxmox-node
```

`plugin-proxmox-node` receives, unchanged apart from imports: `proxmoxConnectionType.ts`, `resolveConnections.ts`, `ProxmoxConnectionsService.ts`, `ProxmoxClient.ts`, `errors.ts` and their tests. `client/tasks.ts` (task polling) stays in the backend — only the actions wait for tasks. The `proxmox.connections` block of `config.d.ts` moves to the node library, which is where the key is read.

Public API of the node library, all `@public`: `resolveProxmoxConnections`, `DefaultProxmoxConnectionsService`, `ProxmoxConnectionsService`, `ProxmoxClient`, the connection, auth, param and fetch types, and the error helpers the backend actions import today. `fakeProxmox.ts` moves to a `./testUtils` entry point of the node library so both consumers' tests use the same fake.

_Alternatives:_ the module importing from `plugin-proxmox-backend` (a module of `catalog` depending on another plugin's backend package pulls the actions plugin into every install and is against Backstage package-role rules); copying the client (two implementations of auth, TLS and redaction to keep in sync).

### 2. Connection scoping takes the consumer's plugin id

`resolveProxmoxConnections` gains a required `pluginId` option that replaces the constant. The backend plugin passes `proxmox`, the catalog module passes `catalog`. This is what `match.plugins` means in the upstream connections framework, and it gives adopters a clean way to hand ingestion a `PVEAuditor` token while the actions keep a privileged one — per connection or per auth entry.

The duplicate-host check already runs after scoping, so it keeps working per consumer.

_Alternative:_ the module also identifying as `proxmox`. Simpler, but it makes it impossible to separate read-only from privileged credentials and contradicts the framework's semantics once connections move upstream.

### 3. Configuration

```yaml
catalog:
  providers:
    proxmox:
      instances: true # each defaults to false
      nodes: true
      vms: true
      containers: true
      owner: group:default/infrastructure # optional, default "unknown"
      schedule: # optional
        frequency: { minutes: 30 }
        timeout: { minutes: 3 }
```

Read with `config.getOptionalBoolean` (which throws on a non-boolean, giving the startup failure the spec asks for) and `readSchedulerServiceTaskScheduleDefinitionFromConfig`. Default schedule: `frequency` 30 minutes, `timeout` 3 minutes, `initialDelay` 3 seconds. Declared in the module's `config.d.ts`.

When no type is enabled the module registers no provider and schedules nothing. When types are enabled but no connection resolves, it logs once at info level and registers nothing.

### 4. One entity provider per connection

Each resolved connection gets its own `EntityProvider` named `proxmox:<instance-id>`, each with its own scheduled task `proxmox-provider:<instance-id>:refresh`, and each applies a `full` mutation. A full mutation only replaces what that provider emitted before, so:

- a failed read simply applies no mutation and the previous entities stay — the isolation the spec requires, for free;
- disabling a type removes its entities on the next successful refresh, because they are missing from the full set.

_Alternative:_ one provider for all connections. A single full mutation cannot express "replace instance A, leave instance B alone", so one unreachable instance would either block all updates or delete its entities.

### 5. One inventory request per refresh

`GET /cluster/resources` returns nodes (`type: node`), virtual machines (`qemu`) and containers (`lxc`) in one call, on single nodes and clusters alike, including `vmid`, `name`, `node`, `template` and `tags`. The provider filters by `type` client-side. The instance entity comes from the connection itself and needs no request, but is only emitted as part of a successful refresh so that all entities of a connection change together.

Auth: `connections.find({ authMethods: ['token', 'password'] })` per connection; one `ProxmoxClient` per connection, created at startup and reused so password tickets are cached.

_Alternative:_ `/nodes` plus `/nodes/{node}/qemu` and `/lxc` — N+1 requests and partial results when one node is offline.

### 6. Entity shape

| Object    | `spec.type`         | `metadata.name`        | `metadata.title`             |
| --------- | ------------------- | ---------------------- | ---------------------------- |
| Instance  | `proxmox-instance`  | `<instance-id>`        | connection title             |
| Node      | `proxmox-node`      | `<instance-id>-<node>` | node name                    |
| VM        | `proxmox-vm`        | `<instance-id>-<vmid>` | guest name, else `VM <vmid>` |
| Container | `proxmox-container` | `<instance-id>-<vmid>` | guest name, else `CT <vmid>` |

- `<instance-id>` is the connection host with the port, `:` replaced by `-` and any other character outside `[a-zA-Z0-9._-]` replaced by `-` (`pve.example.com:8006` → `pve.example.com-8006`). The host, not the title, because the title is free to change and the host is already the connection's identity (duplicate hosts are rejected). Guest ids are unique across a cluster, so VMs and containers cannot collide and survive a migration between nodes.
- A name longer than 63 characters is cut and ends in `-` plus the first 8 hex characters of the SHA-256 of the full name.
- Annotations: `backstage.io/managed-by-location` and `backstage.io/managed-by-origin-location` = `url:<baseUrl>`; `proxmox.com/instance` = host; `proxmox.com/node`; `proxmox.com/vmid`.
- `metadata.links`: one link titled "Proxmox VE" to `<baseUrl>/#v1:0:=<path>` with `node/<node>`, `qemu/<vmid>` or `lxc/<vmid>`; the plain base URL for the instance.
- `metadata.tags`: Proxmox tags split on `;`, `,` and whitespace, lower-cased, characters outside `[a-z0-9+#:-]` replaced by `-`, invalid or over-long results dropped, plus `template` for templates; de-duplicated and sorted for determinism.
- `spec.dependsOn`: `resource:default/<parent>` per the parent rule in the spec. `spec.owner` from config.
- No status, usage or uptime fields (see Non-Goals). Entities are emitted sorted by name.

The mapping is a pure function `(connection, resources, options) → Entity[]`, which is where most tests go.

_Alternative for kind:_ a custom kind. `Resource` is what the catalog model has for infrastructure, needs no extra processor, and is already allowed by default catalog rules.

### 7. Module wiring

`createBackendModule({ pluginId: 'catalog', moduleId: 'proxmox' })` with deps `catalogProcessingExtensionPoint`, `coreServices.rootConfig`, `coreServices.logger`, `coreServices.scheduler`. `connect()` stores the connection and starts the task; the task catches errors, logs them through `client.redact`, and returns, so the scheduler keeps running the task.

The dev backend adds the module after the catalog; the workspace `app-config.yaml` enables all four types, which is a no-op until a connection exists in `app-config.local.yaml`.

### 8. Tag selection for guests

`vms` and `containers` are `boolean | string[]`; `instances` and `nodes` stay boolean because Proxmox has no tags for nodes or for an installation. A list selects a guest when one configured tag, passed through the same conversion as entity tags, is among the guest's entity tags. Matching on the converted form means what the adopter sees on an entity is what they can select by, case does not matter, and the synthetic `template` tag is selectable. An empty list is normalized to `false` when the config is read, so "nothing enabled" keeps a single meaning. The filter lives in the pure mapping, so a guest that loses its tag drops out of the next full mutation like a deleted one.

_Alternatives:_ a separate `tags` option applying to both guest types (cannot select VMs and containers differently, and the user asked for the per-type options to carry it); matching raw Proxmox tags exactly (case-sensitive surprises, `template` not selectable).

## Risks / Trade-offs

- [Entities of a connection that is removed from configuration are not refreshed again] → Confirmed against `@backstage/plugin-catalog-backend` 4.1.0: the catalog deletes the entities of providers that are no longer registered at startup, unless `catalog.orphanProviderStrategy` is `keep`. Documented in the module README.
- [`VM.Audit`-limited credentials silently yield a partial inventory] → Intended (see spec), documented with the `PVEAuditor` recommendation; the refresh logs the number of entities per type at debug level.
- [Moving files between packages breaks deep imports or the API report] → No public API exists on the backend today besides the plugin, so only internal imports change; `yarn tsc:full` and the existing action tests gate the move, and it lands before any provider code.
- [Changing the title of a guest rewrites its entity] → Accepted; titles change rarely and the name stays stable.
- [Large clusters] → One request and one full mutation per connection; the catalog diffs full mutations, so cost scales with changes, not size.
- [A cluster configured through two of its node addresses yields the same guests twice under different instance ids] → Documented; one connection per cluster.

## Migration Plan

Additive. Existing installs keep working without changes after upgrading `plugin-proxmox-backend`, which now pulls in `plugin-proxmox-node`. To adopt: add the module to the backend, set the wanted types under `catalog.providers.proxmox`. To roll back: set the types to `false` (entities are removed on the next refresh) and then remove the module.
