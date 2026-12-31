# Proposal

## Why

"Open in Proxmox VE" leads to the summary of a guest; from there it takes two more clicks to reach its console, which is what people usually want when a machine misbehaves. Proxmox has an address that opens the console directly.

## What Changes

- **Console address (backend):** the details of a running virtual machine or container carry the address of its console page in the Proxmox web interface (noVNC for virtual machines, the terminal for containers); the details of an online node carry the address of its shell. Stopped guests, templates and offline nodes have none.
- **Console link (frontend):** next to "Open in Proxmox VE", the entity card, the "Proxmox" tab (single guest, opened group member, node) and the guest and node pages of the Proxmox page show "Open console" for a guest and "Open shell" for a node. The link opens a new browser tab.

The link only points at Proxmox: the console is served by Proxmox and needs a Proxmox sign-in and the privileges for it there. Backstage proxies nothing and adds no permission.

## Capabilities

### New Capabilities

- `proxmox/console-links`: the direct links from the Backstage views to the console of a virtual machine or container and to the shell of a node in the Proxmox web interface.

### Modified Capabilities

None.

## Impact

- `@backstage-community/plugin-proxmox-common`: optional `consoleUrl` on the guest and node details (minor).
- `@backstage-community/plugin-proxmox-backend`: the details service derives the address from what it already reads; no additional requests (minor).
- `@backstage-community/plugin-proxmox`: a link component and its use in the views (minor).
- No new Proxmox privileges for the connection, no configuration.
