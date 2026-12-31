# Proposal

## Why

The Proxmox plugin can act on a Proxmox VE installation through its actions, but the Software Catalog knows nothing about what runs there: there is no entity for an instance, a node, a virtual machine or a container that a component could depend on, that a team could own, or that a scaffolder template could pick from. Adopters who already configured a Proxmox connection for the actions should get that inventory in the catalog without writing descriptor files by hand.

## What Changes

- Add a catalog entity provider that reads the inventory of every configured Proxmox connection on a schedule and emits `Resource` entities for the instance itself, its nodes, its virtual machines and its containers.
- Add configuration under `catalog.providers.proxmox` with one option per entity type (`instances`, `nodes`, `vms`, `containers`). Every type is **off unless set to `true`**, so installing the module alone adds no entities. `vms` and `containers` also accept a list of tags, which ingests only the guests that carry at least one of them. The same block carries an optional `owner` for the emitted entities and an optional `schedule`.
- Ship the provider in a new package, `@backstage-community/plugin-catalog-backend-module-proxmox`, because an entity provider can only be registered by a module of the catalog plugin.
- Add a new library package, `@backstage-community/plugin-proxmox-node`, and move the connection resolution, the connection lookup and the Proxmox API client into it, so that the existing backend plugin and the new catalog module share one implementation. The actions and their behavior do not change.
- Let connection scoping follow the consuming plugin: the provider uses the connections and auth entries offered to the `catalog` plugin, the actions keep using those offered to `proxmox`. This allows a read-only token for ingestion next to a privileged one for the actions.
- Wire the module into the workspace dev backend and document setup, required Proxmox permissions and the entity model.

No breaking changes. `proxmox.connections` and `connections` entries written for the actions keep working unchanged.

## Capabilities

### New Capabilities

- `proxmox/catalog-entities`: Ingesting Proxmox instances, nodes, virtual machines and containers into the Software Catalog — which types are ingested, how the entities are shaped and named, how they relate to each other, when they are refreshed, and what happens when an instance cannot be read.

### Modified Capabilities

None. `proxmox/connections` keeps its requirements: the declaration, validation, lookup, authentication and TLS rules are reused as they are. That a connection scoped to other plugins is "not offered to Proxmox actions" stays true; the new capability states which connections the provider itself may use.

## Impact

- **New packages** in `workspaces/proxmox/plugins/`: `catalog-backend-module-proxmox` (backend plugin module for `catalog`) and `proxmox-node` (node library). Both need a changeset, a README and API reports.
- **`@backstage-community/plugin-proxmox-backend`**: `src/connections/*`, `src/client/ProxmoxClient.ts` and `src/client/errors.ts` move to `plugin-proxmox-node`; imports change, behavior does not. The `proxmox.connections` schema in `config.d.ts` moves with them. Patch changeset.
- **Configuration**: new optional `catalog.providers.proxmox` block.
- **Dependencies**: the catalog module depends on `@backstage/plugin-catalog-node`, `@backstage/catalog-model`, `@backstage/backend-plugin-api` and `plugin-proxmox-node`; the node library takes over `undici`, `zod`, `@backstage/config` and `@backstage/errors`.
- **Proxmox side**: the credentials used for ingestion need read access to the inventory (the built-in `PVEAuditor` role on `/` is sufficient). Each refresh issues one inventory request per connection.
- **Dev setup and docs**: `plugins/proxmox-backend/dev/index.ts`, the workspace `app-config.yaml`, the workspace `README.md` and the package READMEs.
