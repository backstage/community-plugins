# Proposal

## Why

The Proxmox page opens on a table of guests. Whoever wants to know "is everything up, and how full are we?" has to visit the nodes, the guests and the storages tab and add up the rows. There is no place that answers this at a glance.

## What Changes

- **A new first tab "Overview"** (`/proxmox/overview`) with:
  - **Summary cards** across everything the user may see: nodes online (for example 2/3), virtual machines running (1/3), containers running (2/3), CPU in use, memory in use, storage used, and instances reachable.
  - **A card per node** below: its name and instance, its status with the status circle, CPU, memory and root filesystem usage, its uptime and how many of its guests run. The card links to the page of the node.
- **The page opens on the overview**: `/proxmox` shows it instead of the guests list. The guests list stays at `/proxmox/guests`.
- No new backend endpoint: the overview is computed from the inventory the page already loads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory-page`: the overview tab, and the view that `/proxmox` opens on.

## Impact

- `@backstage-community/plugin-proxmox` (minor): new tab; the landing view of the page changes. Links and bookmarks to `/proxmox/guests` and all other paths keep working.
- No change to the backend, the common package, permissions or configuration.
