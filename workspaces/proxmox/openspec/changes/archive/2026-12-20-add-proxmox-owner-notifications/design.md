# Design

## Context

Inventory guests carry `ownerRefs`, the owners of the catalog entities that refer to them. `ProxmoxReportService.getReport` produces `stale-backup` findings ("no recent backup": no backup, or the newest is older than the report's threshold) with the instance and VMID of the guest. `proxmox:drain-node` (`actions/migration.ts`) lists the guests of the node, plans their targets and migrates them one after the other. Backstage has a notifications service (`@backstage/plugin-notifications-node`): `send({ recipients: { type: 'entity', entityRef }, payload })`, where a group is resolved to its members and `scope` makes a later notification replace an earlier one.

## Decisions

- **One class, `ProxmoxOwnerNotifier`,** with `notifyStaleBackups()` and `notifyDrain(event)`. Both end in the same step: guests grouped by owner, one notification per owner.
- **Owners from the inventory**, read with the backend's own service credentials: a scheduled task has no user, and the drain may be run by somebody who may not read the catalog entities of every guest.
- **The report is asked once.** Its `filter` hook hands the inventory it read to the notifier, so that owners do not need a second read.
- **Scope per owner and subject** (`proxmox:stale-backup:<owner>`, `proxmox:drain:<instance>/<node>:<owner>`): the daily run renews one notification per owner and does not pile them up.
- **Schedule from config**, in the scheduler's own format (`frequency`, `timeout`, `initialDelay`), as the catalog module does. No default schedule: a backend that never asked for notifications must not start sending them after an upgrade.
- **The drain action gets a hook** (`onDrain` in its dependencies) and knows nothing about notifications. The plugin wires the hook when `drains` is set. The hook is awaited, so owners hear before their guest moves, and its failure is logged only.
- **Links point at the Proxmox page** under `/proxmox`: for an owner the guests filtered to "mine", for the fallback owner the reports or the node.
- **A list names five guests**, then "and N more".

## Risks / Trade-offs

- **No notifications backend installed:** sending fails, the run warns per owner. Nothing else is affected.
- **Ownership through the catalog only:** a guest that is not in the catalog has no owner and goes to the fallback, or to nobody.
- **A notification is not withdrawn** when the backup is made; it simply is not renewed.
- **The route of the Proxmox page is assumed** to be `/proxmox`, as the example templates assume it.
