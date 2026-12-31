# Proposal

## Why

A catalog entity can point at exactly one Proxmox virtual machine or container, but a service rarely runs on one: there are replicas, a database next to the application, a staging twin. Teams have to pick one guest or create one entity per guest, and nobody sees the footprint of the whole service in one place.

## What Changes

- **Several ids:** `proxmox.com/vmid` accepts a comma-separated list of ids (`"101, 102, 201"`). A single id behaves exactly as before.
- **Selectors:** two new annotations select guests without naming ids: `proxmox.com/tag` (one or several Proxmox tags; a guest matches when it has at least one of them) and `proxmox.com/pool` (a resource pool). With both, a guest has to match both. The members are worked out on every read, so guests that are added, retagged or removed show up without touching the entity.
- **Group details (backend):** the entity details endpoint answers for such an entity with a new kind of object, a guest group: the member guests with status, node and usage, the totals over all members, and the ids that were named but do not exist.
- **Member details (backend):** two new read-only endpoints return the full details and the usage history of one member of an entity's group. They only answer for guests that currently belong to the group; access follows catalog access like the existing entity endpoints.
- **Group usage history (backend):** the entity usage endpoint returns, for a group, the history of all members taken together.
- **Entity card:** summarizes the group: how many guests, how many are running, and CPU, memory and disk over all of them as usage bars.
- **"Proxmox" tab:** shows the group summary, usage graphs over all members, and a table of the members with usage bars. A row opens that guest's full details inside the tab, with a way back to the group.
- **Inventory:** a guest links to every entity whose list or selector includes it, not only to entities that name its id alone.

Nothing is removed. Entities with one id, a node or an instance behave as before.

## Capabilities

### New Capabilities

- `proxmox/guest-groups`: how a catalog entity refers to several virtual machines and containers at once (id lists, tag and pool selectors), what the backend returns for such a group and for its members, who may read it, and how the entity card, the tab and the inventory present it.

### Modified Capabilities

None. The rules for entities that refer to a single guest, a node or an instance are unchanged; the new capability defines when an entity refers to a group instead.

## Impact

- `@backstage-community/plugin-proxmox-common`: new annotation names `proxmox.com/tag` and `proxmox.com/pool`, a new details type for guest groups, `guests` as a kind of usage history (minor).
- `@backstage-community/plugin-proxmox-backend`: annotation resolution, group details and group usage history, two new `GET` routes for members, entity links by list and selector (minor). A group read costs one cluster-wide request; its usage history one request per member.
- `@backstage-community/plugin-proxmox`: the views also appear on entities with the new annotations; new group summary, group table and member view; new API client methods (minor).
- `@backstage-community/plugin-catalog-backend-module-proxmox`: not affected; ingested entities keep one id each.
- Proxmox permissions: unchanged (`VM.Audit`). A token that may not see a pool's guests yields a smaller group, as Proxmox filters what it returns.
