# Design

## Context

`ProxmoxInventoryService.readInstance` reads `/cluster/resources` once per connection; storage entries (`type: 'storage'`, with `storage`, `node`, `status`, `plugintype`, `content`, `shared`, `disk`, `maxdisk`) are in it and so far only summed up into the storage usage of the instance. The page has three views behind `/proxmox/{guests,nodes,instances}` defined by `INVENTORY_VIEWS`, a filter bar driven by `FILTERS_OF`, and tables built on one `InventoryTable`.

## Decisions

1. **`ProxmoxInventory.storages: ProxmoxInventoryStorage[]`** with `{ connectionTitle, instance, webUrl, storage, nodes, shared, type?, content, status, usage? }`. A shared storage is one entry keyed by name, a local one is keyed by node and name; `nodes` is sorted. `status` is what Proxmox reports (`available`), `unknown` when it reports none, and `partly available` when the nodes of a shared storage disagree. Usage comes from the first node that reports sizes, as the aggregated storage usage of the instance already does. `webUrl` points at the storage in the Proxmox web interface.

2. **A fourth view `storages`** between nodes and instances. `filterStorages` applies instance, node (any of the storage's nodes), status and the text search; the status filter offers the statuses of storages in this view. The count line of the filter bar says "storages".

3. **Table:** name (with "shared" as note), type, contents, status dot, instance (link to the instance page), nodes (a single node links to its page), usage (`AmountUsage`, the bar with the percentage and the amounts as its text). Sort value of the usage column is the used share; initial sort by name.

4. **Compatibility:** the frontend reads `inventory.storages ?? []`, so a newer frontend works with an older backend.

## Risks / Trade-offs

- [Storages the connection may not audit are missing without a hint] → documented; Proxmox does not say that it left something out.
- [No detail page] → the row carries everything Proxmox reports in the resource list; contents belong to a later change, if wanted.
