# Design

## Context

`ProxmoxReportService` makes the report from the inventory and a few extra reads (weekly usage of candidates). Backups are listed per guest for the protection tab by `ProxmoxGuestProtectionService`: `/nodes/<node>/storage?content=backup`, then `/nodes/<node>/storage/<storage>/content?content=backup&vmid=<id>`. Entries carry `vmid`, `ctime` and, from a Proxmox Backup Server, `verification.state`.

## Goals / Non-Goals

**Goals:** the age of the last good backup per guest, across every storage Proxmox VE can see, at the cost of a handful of requests.

**Non-Goals:** talking to a Proxmox Backup Server directly (one that is not attached as a storage is invisible); a configurable threshold; whether a backup can be restored; the backup age in the inventory tables.

## Decisions

- **A finding of the report, not a column of the inventory.** The inventory is polled; the content of a backup storage can be thousands of entries.
- **Read whole storages, not per guest:** per instance, the storages of every online node, then the content of each storage without a `vmid` filter. A shared storage is read once, through the first node that has it; a local one per node. Disabled and inactive storages are skipped — nothing can be read from them, and they are not an error.
- **One kind for "old" and "never":** `stale-backup`, with `lastBackup` (seconds since the epoch) left out when there is none. Same action for the admin; one group on the tab.
- **Eight days:** a week and a day, so that a weekly job is not reported while it runs.
- **"Good" means not known to be bad:** an entry with `verification.state` of `failed` is skipped; unverified backups count.
- **Unreadable storage silences the instance** with a warning, like the unknown backup coverage does: a guest must not be called unprotected because of a storage that did not answer.
- **Backups are matched by VMID within the instance.** A storage shared between two clusters with overlapping VMIDs would mix them up; documented.

## Risks / Trade-offs

- **Large storages** make the report slower; the reads of an instance run six at a time and are part of an explicit "make the report" action.
- **Reused VMIDs:** a new guest inherits the backups of a deleted one with the same id and looks protected.
