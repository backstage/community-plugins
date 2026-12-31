# Design

## Context

The inventory asks the catalog once for every entity with a Proxmox annotation (`ProxmoxInventoryService.entityLinks`, fields kind, namespace, name, annotations) and `indexEntityLinks` maps them to instances, nodes and guests (`entityRefs`). The frontend filters lists with `inventory/filters.ts` (`InventoryFilters`, `LIST_FILTERS`, `deriveFilterOptions`, `filterGuests`), keeps filters in the URL (`useInventoryFilters`) and renders them as multi-selects (`InventoryFilterBar`). The signed-in user's ownership references come from the identity API (`ownershipEntityRefs`).

## Decisions

- **Owners come from the entities that are already read.** The query adds `spec.owner` and `relations`; no further catalog request. The `ownedBy` relation is what the catalog resolved; `spec.owner` is the fallback for entities without relations (tests, entities not yet stitched).
- **`ProxmoxEntityLinks.ownersOf(refs)`** returns the owners of a list of entity references, so the inventory sets `ownerRefs` from the `entityRefs` it computes anyway.
- **`ownerRefs` is optional in the type**, as an older backend does not send it; the frontend treats it as empty.
- **"mine" is a value of the filter**, expanded on the client with `ownershipEntityRefs`. The URL stays shareable: `owner=mine` means the reader's teams, a named owner means that owner.
- **`filterGuests` gets the user's ownership as a third argument**, so it stays pure and testable.
- **Owner labels** drop the default namespace (`group:team-a`), the way the catalog shows references.
- **The overview card** sits with the summary cards, after the containers; computed from the same inventory.
- **Nodes, storages and instances are not filtered by owner:** they are shared infrastructure; an owner filter there would mostly be empty.

## Risks / Trade-offs

- **Ownership through the catalog only.** A guest that is not in the catalog has no owner here, whatever its Proxmox tags say; ingesting guests (catalog module) is what gives them one.
- **Not a permission.** Someone who may see all guests still can; a policy with `proxmox.inventory.read` conditions is the tool for restricting.
