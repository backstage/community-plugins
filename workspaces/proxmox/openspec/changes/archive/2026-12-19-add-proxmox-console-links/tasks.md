# Tasks

## 1. Backend and common

- [x] 1.1 Add the optional `consoleUrl` to the guest and node details in `plugin-proxmox-common` and derive it in the details service (running guests that are no templates, online nodes; escaped names), with tests; update the READMEs and API reports and add changesets

## 2. Frontend

- [x] 2.1 Add the console link next to "Open in Proxmox VE" on the entity card, the tab and the guest and node pages of the Proxmox page, with tests; update the README and add a changeset

## 3. Verification

- [x] 3.1 Run `yarn tsc:full`, `yarn lint:all`, the tests of the changed packages and regenerate the API and knip reports
- [x] 3.2 Check the link in a browser against the dev instance (node shell link; a guest shown as running by a stand-in, as the dev guests cannot run)
