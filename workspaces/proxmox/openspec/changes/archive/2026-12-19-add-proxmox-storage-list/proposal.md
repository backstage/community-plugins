# Proposal

## Why

"Which storage is running full?" is the most common capacity question of a Proxmox installation, and the Proxmox page cannot answer it: it lists guests, nodes and instances, and shows storage only as one sum per instance. Proxmox reports every storage with its usage in the data the inventory already reads.

## What Changes

- **Storages in the inventory (backend):** the inventory response lists the storages of all instances with name, type, contents, status, the nodes that have them and their usage. A shared storage, which every node reports, is listed once. No additional request to Proxmox.
- **"Storages" list (frontend):** the Proxmox page gets a fourth list next to guests, nodes and instances, with a usage bar per storage, sortable by usage, and the instance, node, status and text filters.

The list only reads. A storage has no page of its own; contents and volumes stay in Proxmox.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory`: the inventory additionally lists storages.
- `proxmox/inventory-page`: the page has a fourth view, storages, with its filters.

## Impact

- `@backstage-community/plugin-proxmox-common`: new type `ProxmoxInventoryStorage`, new field `storages` of `ProxmoxInventory` (minor).
- `@backstage-community/plugin-proxmox-backend`: the inventory service derives the storages from `/cluster/resources`, which it reads already (minor).
- `@backstage-community/plugin-proxmox`: a fourth list with its route `/proxmox/storages`, filter and table (minor). The frontend tolerates a backend that does not send storages yet.
- Proxmox privileges: storages the connection may not audit (`Datastore.Audit`) are not reported by Proxmox and therefore not listed.
