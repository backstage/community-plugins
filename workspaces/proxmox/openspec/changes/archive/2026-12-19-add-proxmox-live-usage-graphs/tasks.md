# Tasks

## 1. Common types

- [x] 1.1 Add `ProxmoxUsagePoint` and `ProxmoxUsageHistory` to `proxmox-common`; add optional `disk` to `ProxmoxNodeSummary` and optional `cpu`, `cpus`, `memory`, `disk` to `ProxmoxGuestSummary` (dropping the redeclarations from `ProxmoxInventoryGuest`); add optional `cpu`, `cpus`, `memory`, `storage` to `ProxmoxInventoryInstance`; export them
- [x] 1.2 Update the common README, add a minor changeset, regenerate the API report

## 2. Backend usage history

- [x] 2.1 Add the RRD-to-point mapping for guests and nodes as a pure function with table-driven tests (running guest, stopped guest with totals only, `null` fields, zero disk of a virtual machine, Proxmox 9 extra fields)
- [x] 2.2 Add `ProxmoxUsageHistoryService.getHistory(target)` for guests and nodes using `ProxmoxDetailsService.connect`, with fake-Proxmox tests (found, unknown guest, unknown node, `null` data → empty points, unreachable instance without secrets, only `GET` requests)
- [x] 2.3 Add the instance aggregation (per-node requests in parallel, merge by minute, CPU weighted by CPU count, `missingNodes`) with tests for two nodes, one failing node and no nodes
- [x] 2.4 Add the four `…/usage` routes with the guards of their `details` siblings and the `timeframe` check; supertest tests for allowed, denied, unauthenticated, entity not readable, invalid timeframe and invalid guest id
- [x] 2.5 Extend `ProxmoxInventoryService` with node and guest disk usage and the aggregated CPU, memory and storage of each instance (shared storage counted once); extend its tests and the shared fake inventory
- [x] 2.6 Document the usage routes and the new inventory fields in the backend README, add a minor changeset, regenerate API and knip reports

## 3. Frontend data layer

- [x] 3.1 Add `getEntityUsageHistory`, `getInstanceUsageHistory`, `getNodeUsageHistory`, `getGuestUsageHistory` to `ProxmoxApi` and `ProxmoxClient`, with client tests for the URLs and error handling
- [x] 3.2 Give `usePolledValue` and `useProxmoxDetails` an `intervalMs` option (default 30 s) and add `useProxmoxUsageHistory` polling every 60 s; extend the hook tests for the 5 s interval and the unchanged default
- [x] 3.3 Implement `usageSeries.ts` (`mergeHistory`, `appendLiveSample`, one-hour window) with unit tests for counter rates, counter reset, first sample, long gaps, history replacing older live points and kinds without live values
- [x] 3.4 Add `useUsageSeries(details, history)` that keeps the series per object and resets when the object changes, with a hook test

## 4. Frontend visuals

- [x] 4.1 Add the `recharts` dependency and the `UsageChart` and `Sparkline` wrappers (theme variables, no animation, formatted axes and tooltip, accessible name for the sparkline); add `formatRate` to `format.ts` with tests
- [x] 4.2 Add `UsageBar` and `UsageCell` (`role="meter"`, levels at 75 % and 90 %, text always shown, text only without usage) with tests
- [x] 4.3 Describe the graph cards per kind in `usageCards.ts` and build `UsageSection` (grid of cards with current value, loading placeholder, "no data" reasons, history error with retry); component tests for a running guest, a stopped guest, a node and an instance
- [x] 4.4 Wire `UsageSection` and the 5 s interval into `ProxmoxContent` and `InventoryDetails` through an optional `usage` prop on `GuestDetails`, `NodeDetails` and `InstanceDetails`; extend their tests (history requested once, details re-read after 5 s, failing history leaves the other cards)
- [x] 4.5 Add sparklines and usage bars to `GuestSummary` and `NodeSummary` on the entity card, reading the history once a minute; usage bars in `InstanceSummary` are not applicable; extend the card tests (sparklines present with data, absent without)
- [x] 4.6 Replace the usage text cells with `UsageCell` in `InventoryTables` (adding disk, root filesystem and storage columns), in the nodes table of `InstanceDetails` and the guests table of `NodeDetails`, and use `UsageBar` in the status key-value lists; keep the sort values; extend the page and component tests
- [x] 4.7 Update the frontend README (graphs, bars, refresh intervals, what moves live and what once a minute), add a minor changeset, regenerate API and knip reports

## 5. Verification

- [x] 5.1 Run `yarn tsc:full`, `yarn lint:all` and the tests of the changed packages from the workspace directory
- [x] 5.2 Check in a browser against the pve8 dev instance on separate ports: entity card, entity tab and the three inventory detail pages in the light and dark theme, the bars in the three lists, graphs advancing every 5 s, a stopped guest and a failing history; start a seeded guest for live data if the instance allows it and report what could not be verified
- [x] 5.3 Update the workspace README overview
