# Design

## Context

- The backend already reads live values for one object (`ProxmoxDetailsService.getDetailsOf`) and for all connections (`ProxmoxInventoryService`, from `/cluster/resources`). Both are exposed twice: by catalog entity (catalog access) and by inventory address (`proxmox.inventory.read`). The router has one guard helper for the inventory routes.
- The frontend polls through one hook, `usePolledValue(fetcher)`, with a fixed interval of 30 s, pausing while the page is hidden and after 403/404. The entity tab and the inventory detail pages render the same `GuestDetails` / `NodeDetails` / `InstanceDetails` components; the card uses `GuestSummary` / `NodeSummary` / `InstanceSummary`.
- Usage is text only (`formatCpu`, `formatUsage`). `@backstage/ui` 0.20.1 has no chart, meter or progress bar component, and the plugin has no chart library.
- Proxmox records usage in RRD files and serves them at `/nodes/{node}/rrddata` and `/nodes/{node}/{qemu|lxc}/{vmid}/rrddata` with `timeframe=hour&cf=AVERAGE` (about 70 points, one per minute). Observed on the pve8 dev instance: a stopped guest returns points with only `time`, `maxcpu`, `maxmem`, `maxdisk`, `disk`; the node endpoint returns `null` there (containerized node). Guest rates (`netin`, `netout`, `diskread`, `diskwrite`) are bytes per second in the history but cumulative counters in `status/current`.
- Live node status has no network counters; live instance details carry no usage at all.

## Goals / Non-Goals

**Goals:**

- Graphs that are filled on open and advance every 5 seconds, for guests, nodes and instances, in the entity tab and on the inventory detail pages.
- Sparklines on the entity card; progress bars wherever a usage with a total is shown.
- No change to who may see what: history follows the same two access paths as the details.

**Non-Goals:**

- Selectable time ranges (day, week, month) or zooming. The API takes no range other than the last hour.
- Storing or caching history in Backstage; Proxmox stays the only store.
- Pressure-stall figures and other fields only Proxmox VE 9 records.
- Graphs or sparklines inside the inventory list rows (bars only), and per-storage graphs.
- Configurable intervals.
- Alerts or thresholds beyond the visual states of the bars.

## Decisions

### 1. One history type for all kinds, normalized in the backend

`proxmox-common` gains:

```ts
type ProxmoxUsagePoint = {
  time: number; // epoch seconds
  cpu?: number;
  cpus?: number; // fraction 0..1, count
  ioWait?: number;
  loadAverage?: number;
  memoryUsed?: number;
  memoryTotal?: number;
  swapUsed?: number;
  swapTotal?: number;
  diskUsed?: number;
  diskTotal?: number; // guest disk or node root filesystem
  netIn?: number;
  netOut?: number; // bytes per second
  diskRead?: number;
  diskWrite?: number; // bytes per second
};
type ProxmoxUsageHistory = {
  type: 'vm' | 'container' | 'node' | 'instance';
  timeframe: 'hour';
  points: ProxmoxUsagePoint[];
  missingNodes?: string[]; // instance only
};
```

The backend maps the Proxmox field names (`mem`/`maxmem`, `memused`/`memtotal`, `rootused`/`roottotal`, …) so that the frontend has one shape and the Proxmox 8/9 naming differences stay in one mapping function. Non-finite and `null` values are dropped per field. A guest `disk` of 0 with a total is dropped (Proxmox reports 0 for virtual machines without the agent), matching the inventory rule.

_Alternative:_ pass the raw RRD rows through. Rejected: leaks version-specific names into the browser and makes aggregation a frontend job.

### 2. `ProxmoxUsageHistoryService.getHistory(target)`

A new service next to `ProxmoxDetailsService`, reusing its `connect` and its lookup of a guest's node from `/cluster/resources?type=vm`:

- guest: one `rrddata` request on the guest's node;
- node: one `rrddata` request; unknown node → `NotFoundError` as in the details;
- instance: node list from `/cluster/resources?type=node`, then one request per node in parallel with per-node `try/catch`; points are merged by `time` (rounded to the minute): sums for counts, bytes and rates, CPU and I/O wait weighted by `cpus`. Load average is not aggregated. Nodes that fail or return nothing go to `missingNodes`.

`null` data from Proxmox → `points: []`.

### 3. Four routes mirroring the details

```
GET /entities/:kind/:namespace/:name/usage
GET /inventory/instances/:instance/usage
GET /inventory/instances/:instance/nodes/:node/usage
GET /inventory/instances/:instance/guests/:vmid/usage
```

Same guards as their `details` siblings (catalog lookup with the caller's credentials; `authorizeInventory`). A `timeframe` query parameter other than `hour` is rejected with `InputError`, so the parameter name is reserved without promising more.

### 4. Polling interval becomes a parameter

`usePolledValue(fetcher, { intervalMs })`, default 30 s. `useProxmoxDetails(entity, { intervalMs })`. The tab and `InventoryDetails` pass 5 s; the card and the lists keep the default. A new `useProxmoxUsageHistory` polls the history every 60 s.

The card and the tab each run their own polling as today; they are never visible at the same time.

### 5. Live series are built in the browser by one pure reducer

`usageSeries.ts` holds a pure function `appendLiveSample(series, details, now)` and `mergeHistory(series, history)`:

- `mergeHistory` replaces all points older than the newest history point and keeps newer live points, so the minute-wise re-read corrects the past without making the line jump.
- `appendLiveSample` derives one point from the live details: CPU, memory, swap, disk directly; guest network and disk I/O as `(counter − previousCounter) / seconds`, skipped on the first sample, on a negative difference and when more than 60 s passed (page was hidden).
- Points older than one hour are dropped; at most one live point per second.

A hook `useUsageSeries(details, history)` keeps the series in a ref-backed state keyed by object identity (instance + node/vmid), so navigating to another object starts fresh.

Node network, node I/O wait and all instance figures have no live source; those series only advance with the history re-read. This is stated in the spec rather than papered over with extra requests.

_Alternative:_ have the backend poll and push samples. Rejected: needs state and scheduling in the backend for a purely visual feature.

### 6. Recharts, wrapped in two small components

Add `recharts` (v3) to the frontend plugin. All use goes through:

- `UsageChart`: `ResponsiveContainer` + `AreaChart`/`LineChart` with time axis, formatted value axis, tooltip and legend; props are the series descriptors (`key`, `label`, `dash`) and a value formatter. Animations are disabled (`isAnimationActive={false}`) so that appending a point every 5 s does not re-animate the line.
- `Sparkline`: a fixed-size `LineChart` without axes, with `role="img"` and an `aria-label`.

Colours come from CSS variables of the Backstage UI theme (`var(--bui-fg-…)`, `var(--bui-border…)`) passed as `stroke`/`fill`, so light and dark need no branching. Second series in a card use a dashed stroke in addition to another colour.

The charts are imported lazily with the tab and the detail page (already code-split by the extension loaders); the card imports only `Sparkline`.

_Alternative:_ hand-written SVG. Not chosen (decision by the maintainer): axes, tooltips and responsiveness would have to be rebuilt.

### 7. Graph cards per kind are data, not components

`usageCards.ts` describes the cards per kind as a table — title, series keys, unit (`percent` | `bytes` | `rate` | `number`), domain (fixed 0–1, or 0–total from the newest point) and the "no data" reason — and one `UsageSection` component renders it in a `Grid` of `EntityInfoCard`s. `GuestDetails`, `NodeDetails` and `InstanceDetails` each receive an optional `usage` prop (series + state) and render `UsageSection` between the status card and the rest; without the prop they render as today, which keeps existing tests valid.

### 8. Progress bars are a plain element

`UsageBar` renders `<div role="meter" aria-valuenow aria-valuemin aria-valuemax aria-valuetext>` with an inner fill, plus the existing text. Levels: below 75 % neutral, from 75 % warning, from 90 % danger, using the status colour tokens that `StatusTag` already uses; the percentage text is always present, so the level is never conveyed by colour alone. `UsageCell` wraps it in a table `Cell`. When `used`/`total` or the CPU fraction is missing, only the text is rendered.

Used in: `InventoryTables` (CPU, memory, disk for guests; CPU, memory, root filesystem for nodes; CPU, memory, storage for instances), the nodes table of `InstanceDetails`, the guests table of `NodeDetails`, and the `KeyValueList` rows of the summaries and status cards. Sort values stay the numeric ones already defined.

### 9. Inventory additions come from data already read

`/cluster/resources` already returns `disk`/`maxdisk` for nodes and guests and one `storage` row per node and storage. `ProxmoxInventoryService` adds `disk` to nodes and guests and computes per instance: `cpus`, `cpu` (weighted), `memory`, and `storage` (sum over storage rows; rows with `shared: 1` are counted once per storage id). To show CPU and memory bars in the guests table of a node, `ProxmoxGuestSummary` gains the optional `cpu`, `cpus`, `memory` that `ProxmoxInventoryGuest` already has; `ProxmoxInventoryGuest` then no longer redeclares them. No additional Proxmox request.

### 10. Tests without a running guest

The dev instance has only stopped guests and no node history, so correctness rests on fixtures: `FakeProxmox` responses with running-guest and node RRD rows (including `null` fields and Proxmox 9 extra fields) for the service and router tests; a fixture history for the frontend. Recharts renders nothing measurable in jsdom (zero-size container), so component tests assert on card titles, current values, "no data" texts and the `Sparkline`/`UsageBar` accessible attributes, and the reducer is tested as a pure function. The moving graph itself is checked in the browser against pve8 after starting one seeded guest if the instance allows it; otherwise this is reported as not verified.

## Risks / Trade-offs

- **Load on Proxmox**: a detail view now issues the details requests (2–3) every 5 s instead of every 30 s, plus the history once a minute; an instance history costs one request per node. → Polling stops while the page is hidden and after 403/404; lists stay at 30 s; no fan-out per list row.
- **Field names differ between Proxmox VE 8 and 9** (9 records more fields and changed some RRD schemas). → One mapping function with fixtures for both; unknown fields are ignored, missing ones leave gaps instead of zeros.
- **First live network/disk-I/O point needs two readings**, and live values (instantaneous) are noisier than the one-minute averages of the history. → Accepted; the history re-read replaces live points older than a minute with the averaged values.
- **Node and instance graphs move only once a minute** for series without a live source. → Stated in the spec; CPU and memory of nodes still move every 5 s.
- **Bundle size**: recharts adds a noticeable chunk. → Only loaded with the tab, the detail pages and (sparkline) the card chunk; nothing is added to the app's initial bundle beyond what the extension loaders already split.
- **Tokens without audit privileges** get empty or failing history. → Empty history is a normal state with an explanation; failures stay inside the usage section.
- **`role="meter"` support** in older assistive technology is uneven. → The value is always also present as text.
