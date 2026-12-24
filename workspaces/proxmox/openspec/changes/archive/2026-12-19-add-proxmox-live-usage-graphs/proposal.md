# Proposal

## Why

The Proxmox views show usage as single numbers that update every 30 seconds, so nobody can see whether a virtual machine is busy right now, was busy ten minutes ago, or which guests in a long list are close to their limits. Operators expect what the Proxmox web interface gives them: graphs that move, and bars they can scan.

## What Changes

- **History API (backend):** new read-only endpoints return the usage history Proxmox keeps (its RRD data) for the last hour of a virtual machine, container, node or instance: CPU, memory, swap, network in/out, disk read/write, disk usage, and for nodes I/O wait and load. For an instance the history is the aggregate of its nodes. One endpoint is addressed by catalog entity (catalog access), three by instance/node/guest (guarded by `proxmox.inventory.read`).
- **Graph cards:** the entity "Proxmox" tab and the inventory detail pages gain a "Usage" section with graph cards for CPU, memory, network, disk I/O and disk usage. Graphs open filled with the last hour and then move: a new point is appended from the live values every 5 seconds.
- **Faster refresh on detail views:** the entity tab and the inventory detail pages read the live details every 5 seconds instead of every 30; the entity card and the inventory lists stay at 30 seconds.
- **Sparklines on the entity card:** the Overview card shows small CPU and memory graphs of the last hour next to the current values.
- **Progress bars in tables and summaries:** CPU, memory and disk usage are shown as bars with the value next to them in the inventory lists (guests, nodes, instances), in the guests table of a node, in the nodes table of an instance, and in the status sections of the card and tab.
- **More usage in the inventory:** nodes and containers additionally carry their disk usage, and each instance carries aggregated CPU, memory and storage usage, so that the lists have something to draw.
- **New dependency:** `recharts` in the frontend plugin for the graphs. Progress bars are plain elements styled with Backstage UI tokens.

Nothing is removed and no existing response field changes; new fields are optional.

## Capabilities

### New Capabilities

- `proxmox/usage-history`: the backend API that returns the recent usage history of a Proxmox instance, node, virtual machine or container, by catalog entity or by inventory address, and its access rules.
- `proxmox/usage-graphs`: how usage is visualized in the frontend: the graph cards and their live behaviour, the sparklines, and the progress bars, wherever they appear.

### Modified Capabilities

- `proxmox/entity-views`: the tab refreshes every 5 seconds; the card additionally shows usage bars and sparklines.
- `proxmox/inventory-page`: the detail pages refresh every 5 seconds while the lists stay at 30.
- `proxmox/inventory`: nodes and guests additionally carry disk usage; instances additionally carry aggregated CPU, memory and storage usage.

## Impact

- `@backstage-community/plugin-proxmox-common`: new types for the usage history and new optional fields on the inventory types (minor).
- `@backstage-community/plugin-proxmox-backend`: new history service and four `GET` routes; the inventory service derives the additional figures from the `/cluster/resources` response it already reads (minor). More requests to Proxmox: one per history read (one per node for an instance), and detail views now poll every 5 seconds.
- `@backstage-community/plugin-proxmox`: new `recharts` dependency, new API client methods, graph and bar components, changed polling interval on detail views (minor).
- Proxmox permissions: the history needs the same audit privileges as the details (`VM.Audit` for guests, `Sys.Audit` for nodes); a token without them yields empty graphs with an explanation, not an error page.
- No configuration changes and no change to the permission model.
