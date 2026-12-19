# Proposal

## Why

The report says which guests no backup job covers. A job that covers a guest and has failed for a month looks fine there. What an admin wants to know before the disk dies is when the last good backup of each guest was made.

## What Changes

- **New finding `stale-backup`** in the report: a guest whose newest good backup is more than eight days old, or that has no backup at all, with the time of that backup.
- The backend reads the backup archives of every backup storage of an instance, once per report. A Proxmox Backup Server that is attached as a storage is read like any other, and a backup whose verification failed there does not count as good.
- **Reports tab:** a "No recent backup" group that shows when the last good backup was made.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/reports`: the new finding and its group on the Reports tab.

## Impact

- `@backstage-community/plugin-proxmox-common` (minor): the finding kind and `lastBackup`.
- `@backstage-community/plugin-proxmox-backend` (minor): the report reads the backup storages; one request per node and one per storage and report. Needs `Datastore.Audit`, which `PVEAuditor` has.
- `@backstage-community/plugin-proxmox` (minor): the new group.
- Consumers that switch over every finding kind get a new one.
