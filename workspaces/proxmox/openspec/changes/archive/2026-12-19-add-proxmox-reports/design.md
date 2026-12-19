# Design

## Context

The inventory the backend already assembles has, per guest, its status, CPUs, memory, pool, tags, whether a backup job covers it, and the catalog entities that refer to it. The catalog entities with `proxmox.com/` annotations are read for that with the caller's credentials. Usage histories come from the RRD data of Proxmox, one read per guest. The inventory route applies the inventory permission, also conditionally, with `filterInventory`.

## Goals / Non-Goals

**Goals:** say the five things outright, for what the caller may see; cost close to the Proxmox page; nothing to configure.

**Non-Goals:** configurable thresholds; acting on a finding (deleting, resizing, registering); notifications or a schedule; a history of reports; storage-level findings (orphaned disks, old backups).

## Decisions

- **One service, `ProxmoxReportService`, on top of the inventory.** `ProxmoxInventoryService` gets a method that returns the inventory together with the annotated entities it read, so that the catalog is asked once. The report is a pure function of (inventory, entities, usage averages), which is what the tests exercise.
- **Filter first, then report.** The router filters the inventory under a conditional decision before the report is made, so that no finding and no history read concerns a resource the caller may not see. Entity findings are kept only for instances that are still in the filtered inventory; findings about an instance that is not configured at all are shown only to callers with an unconditional decision.
- **Missing targets come from the same rules as the links.** A function next to `indexEntityLinks` resolves each entity the same way (title or host, the only connection when none is named) and reports what the links silently skip. An instance that failed to read is excluded, or every one of its entities would be reported.
- **`diskSize` on inventory guests** (`maxdisk` of Proxmox): the existing `disk` usage is left out for virtual machines, whose disks Proxmox cannot look into, but the allocated size is known for both kinds.
- **Oversized: weekly averages, fixed thresholds.** Checked only for guests with an uptime of a week, so that the average is of a full week. CPU counts with two or more CPUs (below 10 %), memory with 2 GiB or more (below 30 %). Histories are read six at a time. Memory of a virtual machine without ballooning reads as mostly used, which hides oversizing instead of inventing it.
- **Read on demand.** The tab loads the report when it is opened and on refresh; it does not poll.
- **A tab of the existing page,** `reports`, rendered by its own component with its own request, so that the lists do not wait for it.
- **Finding shape:** `{ kind, connectionTitle, instance, guest?: { vmid, name, type, node, pool }, entityRef?, message, … }` with the figures of the kind (`diskSize`, `cpu`, `cpus`, `memory`). A flat list; the frontend groups.

## Risks / Trade-offs

- **A report on a large estate costs one read per long-running guest.** Bounded concurrency, on demand only. A cache is left for when it is needed.
- **"No entity" is noisy where the catalog module ingests all guests** (then every guest has one) or where nobody annotates (then every guest is reported). It is still the true state.
- **Fixed thresholds** will not fit everyone; they are documented, and the figures are in the finding.
