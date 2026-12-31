# Design

## Context

What Proxmox offers, checked against the dev instance (PVE 8.4, single node) and the API schema:

- `GET /cluster/resources?type=node`: the nodes with `status` (`online`, `offline`). Used everywhere already.
- `GET /cluster/status`: a `cluster` entry (`name`, `nodes`, `quorate`) and `node` entries (`name`, `online`); no `cluster` entry on a standalone node. Needs `Sys.Audit`. It fails on the dev instance for an unrelated reason, which makes "a part cannot be read" a case to handle well.
- `GET /cluster/ha/status/current`: entries of type `quorum` (`quorate`), `master` (`node`), `lrm`, and `service` (`sid`, `state`, `node`).
- `GET /cluster/ceph/status`: `health.status` (`HEALTH_OK`, `HEALTH_WARN`, `HEALTH_ERR`) and `health.checks` (`severity`, `summary.message`); HTTP 500 "binary not installed" without Ceph.
- `GET /nodes/{node}/apt/update`: the pending packages from the node's package cache. Needs `Sys.Modify` on the node, even to read.

## Goals / Non-Goals

**Goals:** one card that answers "is this instance healthy, and if not, what is wrong".

**Non-Goals:** a health column in the instances list (four requests and more per instance on every list refresh); refreshing package lists (`POST apt/update`); subscription and certificate state; Ceph details beyond its own health checks; alerts.

## Decisions

1. **Routes** `GET /entities/:kind/:namespace/:name/health` (the entity must refer to an instance) and `GET /inventory/instances/:instance/health`.

2. **`ProxmoxHealthService.getHealth(instance)`** reads the four sources and the updates of each node that is not offline in parallel (at most eight nodes at a time), each with its own failure handling.

   - Nodes come from `/cluster/resources`; this one is required, its failure fails the request.
   - Quorum: the `cluster` entry of `/cluster/status`; when that cannot be read, the `quorum` entry of the HA status; `cluster: false` when the status has no `cluster` entry and the instance has one node.
   - Ceph absent: an error whose Proxmox text says "not installed", "not initialized" or "binary not installed", or HTTP 404, is "no Ceph", not a warning.
   - Updates: a refusal (403) becomes one warning for the instance, not one per node.

3. **Types:** `ProxmoxInstanceHealth { level, cluster?: { name?, quorate? }, nodes: { node, status, pendingUpdates? }[], ha?: { manager?, services: { id, state, node? }[] }, ceph?: { status, checks: { name, severity, summary }[] }, warnings: { part, message }[] }`; `level` is `ok | warning | critical`; `part` is `quorum | ha | ceph | updates`. `cluster` is absent for a standalone node; `ha` is always there when readable (an empty list means not used).

4. **Level** as the spec says; a part that could not be read does not raise the level by itself, it is listed as a warning text. Unknown HA states count as fine, unknown Ceph statuses as warning.

5. **Frontend:** `InstanceHealthCard` with its own `usePolledValue` (60 seconds), a `KeyValueList` with rows Overall, Quorum, Nodes, High availability, Ceph (only when present) and Updates, and the warnings below. Passed to `InstanceDetails` as `health`, shown between the facts and the usage.

## Risks / Trade-offs

- [`Sys.Modify` just to count updates is more than a read-only connection should have] → the card works without it and says what is missing; the README leaves the choice to the admin.
- [Counts come from the node's last `apt update`] → said in the README; Proxmox refreshes daily by default.
- [A large cluster costs one request per node] → limited concurrency; the card reads once a minute.
