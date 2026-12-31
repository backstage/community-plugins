# Proposal

## Why

Proxmox lists a node in `/cluster/resources` with a status. Where the cluster does not know it — a containerised or single node, or a token that may not see the node there — the status is missing, and the plugin shows `unknown`. The node is then counted as "not online": the overview says "0 / 1 nodes online" in orange and the health of the instance is a warning, although the node answers every request and reports its figures.

## What Changes

- A node whose status the cluster does not report and that answers when it is asked for its own status is reported as `online`, in the inventory (lists, overview, capacity, maintenance, reports), on the page of the node, and in the health of the instance.
- A node the cluster reports as `offline`, or with any other status, is left as reported. A node without a status that does not answer stays `unknown`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/inventory`: the status of a node the cluster does not report.
- `proxmox/instance-health`: the same for the nodes of the health.

## Impact

- `@backstage-community/plugin-proxmox-backend` (patch). No new requests in the inventory and on the node page: both already ask such a node. The health asks a node without a status once more (`/nodes/<node>/status`).
- Nodes that were shown as `unknown` although they work are shown as `online`; an instance whose only complaint was such a node becomes `ok`.
