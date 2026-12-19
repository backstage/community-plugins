# Tasks

## 1. Common

- [x] 1.1 Add the `proxmox.guest.power` permission and the power action and result types to `plugin-proxmox-common`; update README, API report and add a changeset

## 2. Backend

- [x] 2.1 Add `ProxmoxPowerService` (locate guest, reject templates, post the action, bounded wait, failure mapping), with tests
- [x] 2.2 Add the three `POST` routes with their checks and audit events, wire the service and the auditor in the plugin, with router tests for allowed, denied, unreadable entity, non-member, missing inventory permission, invalid action and unauthenticated requests
- [x] 2.3 Update the backend README (API, permission, Proxmox privilege, policy example) and API report and add a changeset

## 3. Frontend

- [x] 3.1 Add `post` and the two power methods to `ProxmoxApi` and `ProxmoxClient`, with tests
- [x] 3.2 Add `usePowerControl` with the menu, the confirmation dialog and the outcome message, with tests for enabled entries, permission, template, confirm, cancel, finished, requested and failed
- [x] 3.3 Show the menu and feedback on the entity card, the tab (single guest and opened group member) and the guest page of the Proxmox page, with tests
- [x] 3.4 Update the frontend README and API report and add a changeset

## 4. Verification

- [x] 4.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the knip reports
- [x] 4.2 Check in a browser: menu on card, tab and guest page, disabled entries, confirmation dialog, outcome message (with the request to Proxmox answered by a stand-in, as the dev guests cannot run)
