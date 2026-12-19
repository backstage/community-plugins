---
'@backstage-community/plugin-proxmox-backend': minor
---

Added `GET /maintenance`, which lists per node the Proxmox VE version, the running kernel, a newer installed kernel that waits for a reboot, and the pending package updates. Added the actions `proxmox:migrate-vm`, `proxmox:migrate-container` and `proxmox:drain-node`, which moves every running guest off a node, with an example template each.
