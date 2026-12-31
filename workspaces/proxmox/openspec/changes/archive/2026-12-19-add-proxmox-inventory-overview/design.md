# Design

## Context

The Proxmox page (`plugins/proxmox/src/inventory/InventoryLists.tsx`) has seven tabs from `INVENTORY_VIEWS` in `routes.ts`: four lists that share one inventory read (`useProxmoxInventory`, refreshed every 30 seconds) and a filter bar, and three tabs (capacity, maintenance, reports) that read their own endpoint on demand. The inventory already has what an overview needs: per node `status`, `cpu` (a fraction), `cpus`, `memory`, `disk` and `uptime`; per guest `type`, `status`, `template` and `node`; per storage `usage` and `shared`, merged per instance; per instance an `error` when it could not be read. Usage is drawn with `CpuUsage` and `AmountUsage` (`usage/UsageBar.tsx`), status with `StatusDot`.

## Goals / Non-Goals

**Goals:** one glance for "is it up, how full is it", from data already loaded.

**Non-Goals:** history or trends (capacity has the forecast); health details such as quorum, HA and Ceph (they need a request per instance; the instance page has them); findings of the report; configurable cards; a new backend endpoint.

## Decisions

- **Frontend only, from the inventory.** No request is added, a conditional permission is already applied by the backend, and the overview refreshes with the lists. A dedicated endpoint would duplicate the sums for no gain.
- **First tab and landing view.** An overview that is not where the page opens is rarely seen. `overview` goes first in `INVENTORY_VIEWS`, and the index route goes there instead of to `guests`. Assumption made for the user: this change of the landing view is wanted; it is one line to keep `guests` instead.
- **The overview shares the inventory state of the lists** (loading placeholder, refresh button, failed-instance and limited notes) but has no filter bar: it is a summary of everything. `isList` in `InventoryLists.tsx` is split into "uses the inventory" and "has filters".
- **Sums are pure functions** (`overview/summary.ts`: `summarize(inventory)`), tested without rendering:
  - nodes: online / all; guests per kind: running / all, templates left out;
  - CPU: Σ `cpu × cpus` of Σ `cpus` over nodes that report both; memory: Σ used of Σ total over nodes that report it;
  - storage: Σ over storages with `usage`; the inventory lists a shared storage once per instance, so nothing is deduplicated here;
  - instances: without `error` / all.
- **Unavailable is not zero.** A sum with no contributing row is `undefined` and renders as "not available" — the read-only dev token sees nodes as `unknown` without figures, which must not read as "0 % used".
- **Card states:** nodes and instances cards are marked as a warning when not all are online or reachable. Usage cards use the existing bar colours. Stopped guests are normal and are not marked.
- **Cards link to the lists with filters preset** (`paths.view('guests', '?type=lxc')` and the like, using the parameter names of `InventoryFilterBar`), so a number can be followed to its rows.
- **Node cards** in a responsive grid (`repeat(auto-fill, minmax(18rem, 1fr))`), sorted not-online first, then instance and name. Guests per node are counted from the inventory by instance and node. With many nodes the grid simply grows; the nodes list remains the sortable view.
- **Components:** `overview/InventoryOverview.tsx` (summary row + node grid), built from Backstage UI `Card`, `Text`, `Flex`, the existing usage bars and `StatusDot`. Each card is a `group` with an accessible name, as the report sections are, so tests find them without test ids.

## Risks / Trade-offs

- **Storage totals can count a disk twice** when two storages are directories on the same filesystem; Proxmox reports them separately and so does the storages list. Stated in the README.
- **CPU "in use" is a moment**, 30 seconds old at most; it is a level indicator, not a measurement.
- **The landing view changes** for existing users. Every path keeps working; mentioned in the changeset.
