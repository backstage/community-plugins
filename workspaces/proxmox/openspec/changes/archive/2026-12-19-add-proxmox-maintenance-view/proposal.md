# Proposal

## Why

Patching a cluster starts with two questions that take a visit to every node to answer: which nodes have updates waiting, and which already installed a new kernel and still run the old one. It continues with moving the guests off a node before it is rebooted. Both are routine, and neither can be done from Backstage.

## What Changes

- **New endpoint `GET /maintenance`:** per node, its Proxmox VE version, its uptime, the kernel it runs, a newer kernel that is installed and waits for a reboot, the number of pending package updates, and how many guests run on it.
- **New "Maintenance" tab** on the Proxmox page with these figures, nodes that wait for a reboot marked.
- **New actions** `proxmox:migrate-vm` and `proxmox:migrate-container`, which move one guest to another node, and `proxmox:drain-node`, which moves every running guest off a node — to a given node or to the nodes with the most free memory. With an example template each.

## Capabilities

### New Capabilities

- `proxmox/maintenance`: what the maintenance view reads, who sees it and how it is shown.

### Modified Capabilities

- `proxmox/actions`: the three migration actions.
- `proxmox/inventory-page`: "Maintenance" is a tab of the page.

## Impact

- `@backstage-community/plugin-proxmox-common` (minor): the maintenance types.
- `@backstage-community/plugin-proxmox-backend` (minor): the endpoint, the actions, the templates. The view issues three read requests per node. The pending updates need `Sys.Modify` on the node in Proxmox VE 8, which a read-only token does not have; they are left out then. Migrating needs `VM.Migrate`.
- `@backstage-community/plugin-proxmox` (minor): the tab, and `getMaintenance` on the API — custom implementations of `ProxmoxApi` have to add it.
- The migration actions change where guests run, and a container is restarted when it is moved. They are marked destructive, so a dry run skips them.
