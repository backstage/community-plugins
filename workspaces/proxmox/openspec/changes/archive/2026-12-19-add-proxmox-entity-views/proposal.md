# Proposal

## Why

The catalog now lists Proxmox instances, nodes, virtual machines and containers, but an entity page shows nothing beyond a name, tags and a link: to see whether a VM runs, how much memory it has or which disks are attached, people still have to open the Proxmox web interface. The same is true for a `Component` that an adopter annotated by hand to say "this service runs on VM 101". The frontend plugin in this workspace is still the unmodified scaffold and shows none of this.

## What Changes

- Replace the scaffolded content of `@backstage-community/plugin-proxmox` with entity page extensions for the **new frontend system only**, built with **Backstage UI** components only:
  - a card for the entity Overview with status and key facts;
  - a "Proxmox" tab with all details of the object.
- Show both on **every** catalog entity that carries a `proxmox.com/` annotation — the `Resource` entities of the catalog module, and any other entity, such as a `Component`, that an adopter annotated.
- Cover four kinds of objects, chosen from the annotations: instances, nodes, virtual machines and containers.
- Add a read-only HTTP endpoint to `@backstage-community/plugin-proxmox-backend` that takes an entity reference, loads that entity from the catalog with the caller's own credentials, resolves its annotations to a Proxmox object and returns the object's current status and configuration. A user can therefore only read Proxmox objects of entities they are allowed to see.
- Add `@backstage-community/plugin-proxmox-common` with the annotation names and the response types shared by the backend, the catalog module and the frontend.
- Remove the scaffolded `/proxmox` page, its route and the `TodoPage`/`TodoList` components from the frontend plugin. The package is unreleased (`0.0.0`), so nothing an adopter uses is removed.
- Add example entities with hand-written annotations to the dev setup and document the annotations.

No change to the catalog module's behavior or to the actions.

## Capabilities

### New Capabilities

- `proxmox/entity-details`: Reading the live details of the Proxmox object a catalog entity refers to — how the `proxmox.com/` annotations select an instance and an object, what is returned for an instance, node, virtual machine and container, who may read it, and how failures are reported.
- `proxmox/entity-views`: Presenting those details on the catalog entity page — on which entities the card and the tab appear, what each shows per kind of object, and how loading, refreshing and failures look.

### Modified Capabilities

None. `proxmox/catalog-entities` already defines the annotations the provider writes, and they are used as they are. `proxmox/connections` is reused unchanged: the endpoint uses the connections offered to the `proxmox` plugin, like the actions.

## Impact

- **`@backstage-community/plugin-proxmox`** (frontend): scaffold removed; new API client, card and tab extensions; `@backstage/core-components` and `@backstage/theme` are dropped in favor of `@backstage/ui`; new dependencies on `@backstage/plugin-catalog-react`, `@backstage/catalog-model` and the common package. It gets its first API report and release tags.
- **`@backstage-community/plugin-proxmox-backend`**: gains an HTTP router with one read-only route and dependencies on `express`, `express-promise-router`, `@backstage/plugin-catalog-node` and the common package.
- **New package** `plugins/proxmox-common` (common library).
- **`@backstage-community/plugin-catalog-backend-module-proxmox`**: takes the annotation names from the common package; no behavior change.
- **Proxmox side**: every opened card or tab, and every refresh, issues a few read requests with the credentials of the `proxmox` plugin's connection. Read permissions (`Sys.Audit`, `VM.Audit`) are sufficient for this endpoint.
- **Adopters**: must install both the frontend plugin and the backend plugin to get the views; the catalog module is optional.
- **Dev setup and docs**: example entities under `examples/`, the workspace `app-config.yaml`, and the READMEs of the frontend and backend plugins.
