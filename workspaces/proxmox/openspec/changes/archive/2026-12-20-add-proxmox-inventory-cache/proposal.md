# Proposal

## Why

The inventory is read from Proxmox on every request: up to four requests per connection, plus one per node the cluster says nothing about. The Proxmox page asks for it every 30 seconds per open tab, and the reports, the capacity and maintenance views, the notifications and the reading actions each read it again. With twenty people on the page that is the same answer fetched twenty times, with the connection's own token every time, so it is the same for everybody.

## What Changes

- **The backend keeps what it read from Proxmox for a short time** (10 seconds by default), per connection, and shares it between everybody who asks. Requests that arrive while a read is under way wait for that read instead of starting another.
- **What a caller may see is still decided per request:** the permission decision and the catalog entities of the caller are applied to the shared answer, not cached with it.
- **A failed read is not kept**; the next request tries again.
- **Changes through Backstage are seen at once:** a power action of the plugin and any Proxmox scaffolder action make the backend forget what it kept.
- **The refresh button of the Proxmox page asks for a fresh read** (`GET /inventory?fresh=true`).
- `proxmox.inventory.cacheSeconds` sets the time; `0` turns caching off.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory`: the inventory may be a few seconds old.
- `proxmox/inventory-page`: refreshing asks for a fresh read.

## Impact

- `@backstage-community/plugin-proxmox-backend` (minor): behaviour change — the inventory, and what is derived from it, can be up to `cacheSeconds` behind Proxmox for changes made outside Backstage. Kept in the memory of each backend instance.
- `@backstage-community/plugin-proxmox` (minor): `getInventory` of the API takes an option; the refresh button uses it.
- Details of a single instance, node or guest are not cached and stay live.
