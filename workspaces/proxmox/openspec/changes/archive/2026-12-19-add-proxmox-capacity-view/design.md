# Design

## Context

The inventory (`ProxmoxInventoryService`) already has everything about commitment: every node with its CPUs and memory, every guest with its node, status, CPUs and memory size. What it lacks is history. Proxmox records the usage of a storage and serves it at `/nodes/<node>/storage/<storage>/rrddata` with `used` and `total` per point. The Reports tab is the model for a tab that is made on request rather than polled.

## Goals / Non-Goals

**Goals:** answer "is there room" and "when is it full" on one tab, from figures Proxmox has.

**Non-Goals:** thresholds or alerts; forecasts for CPU or memory; ballooning, KSM or CPU limits and pinning; history of the commitment; Ceph pools beyond what Proxmox reports as storages.

## Decisions

- **The backend sums, the frontend divides.** The API answers with counts and bytes (`assignedCpus`, `assignedMemory`, `configuredCpus`, `configuredMemory`); ratios and "free to assign" are presentation. "Assigned" is about running guests, which is what competes for the node; "configured" is about all guests, which is what happens when everything is started.
- **Free to assign = memory of the node − memory assigned to running guests**, floored at zero. Deliberately not "free right now": memory a guest does not use today is still promised.
- **CPU as a ratio (`1.5 : 1`), memory as a share.** CPU overcommit is normal and unbounded, memory beyond 100 % is a risk; only that one is marked.
- **Growth is a least-squares line** through the month of recorded `used`, in bytes per day; it needs ten points over three days. Full at = now + (total − used now) / growth, when growth is positive. No smoothing, no seasonality: it is a hint for a conversation.
- **Storages are read like the backups:** a shared one once through its first node, six at a time; a failure is counted into one warning.
- **Permissions:** the figures are made from everything and then cut down to the instances, nodes and storages the caller may see. A node the caller may see shows sums over guests they may not; sums reveal no guest, and a commitment made from a part of the guests would be wrong.
- **Read on opening and on request,** like the report, with a hook of the same shape.

## Risks / Trade-offs

- **Thin provisioning and shared pools** (several storages on one ZFS pool or Ceph cluster) make "full at" optimistic or pessimistic; said in the documentation.
- **Containers without a memory limit** report the memory of the node; rare, and it shows as an obviously overcommitted node.
