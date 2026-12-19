# Tasks

## 1. Backend and common

- [x] 1.1 Add the `ProxmoxInstanceHealth` types to `plugin-proxmox-common`
- [x] 1.2 Add `ProxmoxHealthService` (nodes and quorum, HA, Ceph, updates, level, warnings), with tests
- [x] 1.3 Add the two `health` routes with the access rules of the details next to them, with router tests
- [x] 1.4 Update the backend and common READMEs and API reports and add changesets

## 2. Frontend

- [x] 2.1 Add the client methods and the "Health" card, with tests
- [x] 2.2 Show the card on the tab of an instance entity and on the instance page, with tests
- [x] 2.3 Update the frontend README and API report and add a changeset

## 3. Verification

- [x] 3.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the knip reports
- [x] 3.2 Check the card in a browser against the dev instance, and with stand-in data for a cluster with problems
