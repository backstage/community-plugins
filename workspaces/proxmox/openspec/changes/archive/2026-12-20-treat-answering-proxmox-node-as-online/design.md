# Design

## Context

`nodeSummary` (`ProxmoxDetailsService.ts`) maps a missing status to `unknown`. The inventory (`fillNodeFigures`) and the node details already read `/nodes/<node>/status` for such a node to get its figures. The health service reads `/cluster/resources` itself, maps a missing status to `unknown`, and counts every node that is not `online` as a warning.

## Decisions

- **Only a missing status is replaced.** `offline` and any other word Proxmox reports are facts of the cluster; a missing one is the absence of a fact, and an answer from the node is better evidence than none.
- **An answer is the evidence.** `/nodes/<node>/status` is served by the node itself (proxied by the one that is asked); it cannot be answered by a node that is down. A 403 is no answer about the state, so the node stays `unknown`.
- **In the inventory the status is set where the figures are filled in**, before the instance counts its online nodes — one place, no extra request.
- **Node details:** the read that exists decides; when it fails for a node without a status the details are still served, as `unknown` (today the failure fails the page; that is kept for nodes with a status).
- **Health:** nodes without a status are asked once, six at a time, before the level is derived.

## Risks / Trade-offs

- A node that is fenced but still answers through another node is not possible: Proxmox proxies to the node itself.
- One request more per status-less node in the health. Clusters that report their nodes are not affected.
