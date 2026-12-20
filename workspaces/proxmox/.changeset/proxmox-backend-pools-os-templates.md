---
'@backstage-community/plugin-proxmox-backend': minor
'@backstage-community/plugin-proxmox-common': minor
'@backstage-community/plugin-proxmox-node': minor
---

Added `GET /inventory/pools` and `GET /inventory/os-templates`, which list the resource pools and the container templates of all connections for forms to choose from. Both require `proxmox.inventory.read`. In conditional permission decisions a resource pool is now a resource of the kind `pool`, which `IS_IN_POOL` and `IS_KIND` match. The self-service example templates now pick the connection, node, guest, storage, pool and templates from Proxmox, and need the Proxmox frontend plugin.
