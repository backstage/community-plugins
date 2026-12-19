# Proposal

## Why

Backstage search is where people start when they know a name and nothing else: "web-01", "pve3". Today it finds a Proxmox guest only if the catalog happens to have an entity for it, and then leads to the entity, not to the machine. Everything the Proxmox page lists should be one search away, for the people who may see it.

## What Changes

- **New package `@backstage-community/plugin-search-backend-module-proxmox`:** a module for the search backend that indexes the instances, nodes, virtual machines and containers of the configured Proxmox connections as documents of the type `proxmox`. A result leads to the resource's page on the Proxmox page.
- **Results follow the inventory permission.** The documents are guarded by `proxmox.inventory.read`, each with the resource reference of what it describes, so a user finds exactly what the Proxmox page would show them, including under a conditional decision.
- **Result item (frontend):** the Proxmox plugin provides a search result item for these documents, with the kind of resource, where it is, its status and tags.
- **Document type (common):** `ProxmoxSearchDocument`.

Storages are not indexed; they have no page to lead to.

## Capabilities

### New Capabilities

- `proxmox/search`: what is indexed for Backstage search, where a result leads, who finds it, and how it is shown.

### Modified Capabilities

None.

## Impact

- New package `plugins/search-backend-module-proxmox` (first release). It reads Proxmox itself, with the connections that are available to the plugin `search`; a connection whose `match.plugins` is restricted has to list `search`.
- `@backstage-community/plugin-proxmox-common`: the document type (minor).
- `@backstage-community/plugin-proxmox`: a search result item extension; new dependencies on the search libraries (minor).
- Dev app and dev backend of the workspace: search is added, so that it can be tried.
- One run costs one request per connection (`/cluster/resources`), every ten minutes by default.
