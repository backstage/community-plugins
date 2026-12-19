---
'@backstage-community/plugin-proxmox': minor
---

The Proxmox page has a "Maintenance" tab that shows which nodes have updates pending or wait for a reboot, and how many guests run on them. `ProxmoxApi` gained `getMaintenance`; a custom implementation of the API has to add it.
