# Design

## Context

`GET /nodes/{node}/tasks` lists the tasks of a node, newest first, with `upid`, `type`, `id` (the guest id or another subject), `user`, `starttime`, `endtime` and `status` (`OK`, `WARNINGS: n`, or the error text; none while running). It takes `limit`, `vmid`, `errors=1` and `source=all` (archive and active). Verified against the dev instance, which has failed starts to show.

## Goals / Non-Goals

**Goals:** "what happened to this guest or node, and did it work" at a glance.

**Non-Goals:** the log of a task; stopping tasks; tasks of a whole instance (cluster health is a separate change); tasks of a guest on a node it has left.

## Decisions

1. **Routes** `GET /entities/:kind/:namespace/:name/tasks` (the entity must refer to a single guest or to a node), `GET /entities/…/guests/:vmid/tasks`, `GET /inventory/instances/:instance/guests/:vmid/tasks`, `GET /inventory/instances/:instance/nodes/:node/tasks`, each with the optional query `errors=true|false`.

2. **`ProxmoxTasksService.getTasks(target, { errorsOnly })`** reads `/cluster/resources` to find the guest's node, or to check that the node exists (Proxmox answers an unknown node with a name lookup error), then `/nodes/{node}/tasks` with `limit=25`, `source=all`, `vmid` for a guest and `errors=1` when asked.

3. **Types:** `ProxmoxTask { id, type, subject?, user?, node, startTime, endTime?, outcome: 'running' | 'ok' | 'warning' | 'failed', message? }` and `ProxmoxTaskList { type: 'vm' | 'container' | 'node', vmid?, node, errorsOnly, tasks }`. `message` is Proxmox's status text for warnings and failures. Times in seconds since the epoch.

4. **Frontend:** `TasksCard` with its own `usePolledValue` (30 seconds) and a "Failed only" switch that changes the fetcher. A table with task (label from a map of the common Proxmox task types, the raw type otherwise; subject as note), started (age and date), duration, user, outcome (status dot, reason below). Passed to `GuestDetails` and `NodeDetails` as `tasks`, placed below the snapshots and backups of a guest and below the usage of a node.

## Risks / Trade-offs

- [Node task lists are dominated by console sessions] → the "Failed only" switch asks Proxmox for failures, so they are found regardless.
- [A connection without `Sys.Audit` sees only its own tasks] → documented; Proxmox does not say that it left something out.
