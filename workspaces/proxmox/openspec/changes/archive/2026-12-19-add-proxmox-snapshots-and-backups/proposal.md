# Proposal

## Why

"Is this machine backed up, and can I roll it back?" is asked about every guest sooner or later, and today it needs a Proxmox login to answer. The data is there: Proxmox lists the snapshots of a guest, the backup archives in its storages, and the guests that no backup job covers.

## What Changes

- **Protection API (backend):** new read-only endpoints return, for one guest, its snapshots, its backup archives in the backup storages of its node, and whether a backup job covers it. One endpoint per way a guest is addressed (by entity, as a member of an entity's group, by instance and id), with the access rules of the details next to it. A part that cannot be read is named in the response instead of failing it.
- **"Snapshots" and "Backups" cards (frontend):** the "Proxmox" tab of a guest, the view of an opened group member and the guest page of the Proxmox page list the snapshots and the backups, newest first, and warn when no backup job covers the guest.
- **Last backup on the entity card:** the Overview card of a guest shows when it was last backed up, and the same warning.
- **Guests without a backup job in the inventory:** the inventory says for every guest whether a backup job covers it, and the guests list of the Proxmox page gets a sortable "Backup job" column.

Nothing is created, restored or deleted: the views read. The outcome of single backup runs is part of the task history, which is a separate change.

## Capabilities

### New Capabilities

- `proxmox/guest-protection`: the snapshots and backups of a virtual machine or container and its coverage by backup jobs: how the backend reads them, who may read them, and where the frontend shows them.

### Modified Capabilities

None.

## Impact

- `@backstage-community/plugin-proxmox-common`: new types for snapshots, backups and the protection of a guest; optional `backupJob` on the inventory guest (minor).
- `@backstage-community/plugin-proxmox-backend`: a service and three `GET` routes; one more request per instance when the inventory is read (minor).
- `@backstage-community/plugin-proxmox`: new API client methods, two cards, a row on the entity card and a column in the guests list (minor).
- Proxmox privileges: snapshots need `VM.Audit`; backup archives need `Datastore.Audit` on the backup storages (or `VM.Backup` on the guest); the backup job coverage needs `Sys.Audit` on `/`. What is missing is reported as not readable.
