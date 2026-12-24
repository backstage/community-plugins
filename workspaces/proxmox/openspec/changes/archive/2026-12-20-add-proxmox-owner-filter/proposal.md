# Proposal

## Why

The Proxmox page shows every guest a user may see. A developer wants the handful that belong to their team; today they have to know their names or tags. The catalog already knows who owns the entities that refer to a guest — also for guests ingested from Proxmox, whose owner comes from a tag, the pool or the description.

## What Changes

- **The inventory says who owns each guest:** the owners of the catalog entities that refer to it (`ownerRefs`).
- **The guests list gets an "Owner" filter** with the owners that occur, and one entry "My teams and me" that selects the guests owned by the signed-in user or a group they belong to. Like the other filters it is part of the address (`?owner=mine`), so "my team's machines" can be bookmarked.
- **The overview gets a card "Owned by my teams"** (running of all) that links to that filtered list; it is left out when the user owns no guest.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory`: the owners of a guest.
- `proxmox/inventory-page`: the owner filter and the overview card.

## Impact

- `@backstage-community/plugin-proxmox-common` (minor): `ownerRefs` on `ProxmoxInventoryGuest`.
- `@backstage-community/plugin-proxmox-backend` (minor): the catalog query of the inventory also asks for owner and relations.
- `@backstage-community/plugin-proxmox` (minor): filter and card. Ownership is a view, not a permission: what a user may see is still decided by `proxmox.inventory.read`.
