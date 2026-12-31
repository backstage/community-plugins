# Tasks

## 1. Common types

- [x] 1.1 Add the `proxmox.com/tag` and `proxmox.com/pool` annotation names, `ProxmoxGuestGroupDetails`, the optional `pool` of the guest summary, and `guests` with `missingGuests` on the usage history to `plugin-proxmox-common`; update README, API report and add a changeset

## 2. Backend

- [x] 2.1 Extend `resolveProxmoxTarget` with id lists and tag/pool selectors and their precedence, with unit tests
- [x] 2.2 Add `selectGuests` and the group details (members, totals, missing ids, empty group) to the details service, with tests
- [x] 2.3 Add the group usage history (bounded parallel reads, missing members) to the history service, with tests
- [x] 2.4 Add the member details and member usage routes with their membership check, with router tests for members, non-members, single-guest entities and unreadable entities
- [x] 2.5 Make `indexEntityLinks` and the inventory's catalog query include group entities, with tests
- [x] 2.6 Update the backend README and API report and add a changeset

## 3. Frontend

- [x] 3.1 Add the member methods to `ProxmoxApi` and `ProxmoxClient` and show the views on entities with the new annotations, with tests
- [x] 3.2 Add the group summary to the entity card (title, counts, usage bars, missing ids, empty group), with tests
- [x] 3.3 Add the group view to the tab: summary, usage graphs for groups, members table with usage bars, with tests
- [x] 3.4 Open a member inside the tab through the `vmid` search parameter, with the way back and the "not part of this entity" case, with tests
- [x] 3.5 Update the frontend README and API report and add a changeset

## 4. Verification

- [x] 4.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the knip reports
- [x] 4.2 Check in a browser against the pve8 dev instance with a temporary entity for an id list, a tag and a pool: card, tab, opening a member and going back, and the entity links in the inventory
