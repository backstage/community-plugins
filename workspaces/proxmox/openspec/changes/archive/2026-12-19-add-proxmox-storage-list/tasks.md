# Tasks

## 1. Backend and common

- [x] 1.1 Add `ProxmoxInventoryStorage` and `ProxmoxInventory.storages` to `plugin-proxmox-common`
- [x] 1.2 Derive the storages in the inventory service (shared ones once, status, usage), with tests
- [x] 1.3 Update the backend and common READMEs and API reports and add changesets

## 2. Frontend

- [x] 2.1 Add the `storages` view: route, tab, filter (`filterStorages`, options, count line), with tests
- [x] 2.2 Add the storages table with the usage bar and its sorting, with tests
- [x] 2.3 Update the frontend README and add a changeset

## 3. Verification

- [x] 3.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the API and knip reports
- [x] 3.2 Check the list in a browser against the dev instance
