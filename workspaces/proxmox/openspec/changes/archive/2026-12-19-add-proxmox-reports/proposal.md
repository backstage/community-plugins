# Proposal

## Why

A Proxmox estate and a catalog drift apart: machines are created by hand and never get an owner, components keep pointing at machines that were deleted, stopped machines keep their disks for years, and a guest that got eight cores for a launch still has them. Each of these is visible today only to somebody who compares lists. The plugin already reads everything needed to say it outright.

## What Changes

- **Report API (backend):** `GET /reports` answers with findings about what the caller may see of the inventory:
  - **No catalog entity** — a guest that no entity refers to.
  - **Missing in Proxmox** — an entity whose `proxmox.com/` annotations name an instance that is not configured, a node or guest that does not exist, or a tag or pool that selects nothing.
  - **Stopped with disk** — a stopped guest that still has disk space allocated.
  - **Oversized** — a guest that ran all week and used on average less than 10 % of its CPUs or less than 30 % of its memory.
  - **No backup job** — a guest that no backup job covers.
- **Reports tab (frontend):** the Proxmox page gets a "Reports" tab with one table per kind of finding, each row linking to the guest or the entity.
- **Types (common):** `ProxmoxReport`, `ProxmoxReportFinding`; the inventory says how much disk a guest has allocated.

Templates are left out of every guest finding. Nothing is changed in Proxmox or in the catalog; the report only reads.

## Capabilities

### New Capabilities

- `proxmox/reports`: which findings the report has, when a resource counts, who sees them, and how they are shown.

### Modified Capabilities

- `proxmox/inventory-page`: the page has a fifth tab.

## Impact

- `@backstage-community/plugin-proxmox-backend`: new route and service (minor).
- `@backstage-community/plugin-proxmox`: new tab, API method `getReport` (minor).
- `@backstage-community/plugin-proxmox-common`: new types, `diskSize` on inventory guests (minor).
- Cost of one report: the inventory (as for the Proxmox page) plus one usage-history read per guest that has been running for a week. It is read when the tab is opened and on refresh, not polled.
- The thresholds are fixed in this version.
