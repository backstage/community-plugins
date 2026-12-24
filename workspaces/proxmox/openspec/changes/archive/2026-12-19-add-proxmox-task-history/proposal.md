# Proposal

## Why

When a machine does not come up, the answer is in the Proxmox task log: "start failed: QEMU exited with code 1", "bridge 'vmbr0' does not exist". The views show the state of a guest or node, but not what was done to it and whether it worked, so the first step of every investigation is still a Proxmox login.

## What Changes

- **Task API (backend):** new read-only endpoints return the most recent Proxmox tasks of a virtual machine or container and of a node — what was done, by whom, when, how long it took and how it ended — optionally only the tasks that failed. One endpoint per way a guest or node is addressed (by entity, as a member of an entity's group, by instance and id or name), with the access rules of the details next to it.
- **"Tasks" card (frontend):** the "Proxmox" tab of a guest or node, the view of an opened group member and the guest and node pages of the Proxmox page list the recent tasks with their outcome, failures set apart with the reason Proxmox gives, and a switch to see only the failed ones.

The views read; task logs line by line and stopping tasks stay in Proxmox.

## Capabilities

### New Capabilities

- `proxmox/task-history`: the recent Proxmox tasks of a guest or node: how the backend reads them, who may read them, and where the frontend shows them.

### Modified Capabilities

None.

## Impact

- `@backstage-community/plugin-proxmox-common`: new types `ProxmoxTask` and `ProxmoxTaskList` (minor).
- `@backstage-community/plugin-proxmox-backend`: a service and four `GET` routes (minor). Two requests to Proxmox per read.
- `@backstage-community/plugin-proxmox`: new API client methods and the "Tasks" card (minor).
- Proxmox privileges: a connection sees the tasks of a guest with `VM.Audit` on it and all tasks of a node with `Sys.Audit` on the node; without them Proxmox lists only the tasks the connection started itself.
