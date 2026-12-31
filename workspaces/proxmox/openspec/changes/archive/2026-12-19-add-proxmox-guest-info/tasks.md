# Tasks

## 1. Backend and common

- [x] 1.1 Add the `ProxmoxGuestInfo` types to `plugin-proxmox-common`
- [x] 1.2 Add `ProxmoxGuestInfoService` (containers, virtual machines with agent, the four reasons for missing information), with tests
- [x] 1.3 Add the three `guest-info` routes with the access rules of the details next to them, with router tests
- [x] 1.4 Update the backend and common READMEs and API reports and add changesets

## 2. Frontend

- [x] 2.1 Add the client methods and the `useGuestInfo` hook, with tests
- [x] 2.2 Add the "Guest system" card to the tab (single guest and group member) and the guest page, and the IP addresses to the entity card, with tests
- [x] 2.3 Update the frontend README and API report and add a changeset

## 3. Verification

- [x] 3.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the knip reports
- [x] 3.2 Check in a browser: the card of a stopped dev guest explains itself; a running guest with agent data is shown through a stand-in
