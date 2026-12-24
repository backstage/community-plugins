# Tasks

## 1. Backend and common

- [x] 1.1 Add the protection types and the optional `backupJob` of inventory guests to `plugin-proxmox-common`
- [x] 1.2 Add `ProxmoxGuestProtectionService` (snapshots, backups across storages, coverage, warnings for parts that cannot be read), with tests
- [x] 1.3 Add the three `protection` routes through a shared helper for guest routes, with router tests
- [x] 1.4 Add the backup job coverage to the inventory, with tests
- [x] 1.5 Update the backend and common READMEs and API reports and add changesets

## 2. Frontend

- [x] 2.1 Add the client methods and the `useGuestProtection` hook, with tests
- [x] 2.2 Add the "Snapshots" and "Backups" cards to the tab (single guest and group member) and the guest page, and the last backup to the entity card, with tests
- [x] 2.3 Add the "Backup job" column to the guests list, with tests
- [x] 2.4 Update the frontend README and API report and add a changeset

## 3. Verification

- [x] 3.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the knip reports
- [x] 3.2 Check in a browser against the dev instance (no snapshots, no backups, no backup job) and with a stand-in for a guest that has snapshots and backups
