---
'@backstage-community/plugin-proxmox': minor
---

The Proxmox page has a "Capacity" tab that shows CPU and memory commitment per node and instance, the memory that is free to assign, and when each storage runs full. `ProxmoxApi` gained `getCapacity`; a custom implementation of the API has to add it.
