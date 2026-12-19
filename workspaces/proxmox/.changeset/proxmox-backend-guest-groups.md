---
'@backstage-community/plugin-proxmox-backend': minor
---

A catalog entity can now refer to several virtual machines and containers: `proxmox.com/vmid` accepts a comma-separated list of ids, and the new `proxmox.com/tag` and `proxmox.com/pool` annotations select guests by tag and resource pool. The entity details and usage history are then those of the group, two new routes serve a single guest of the group, and the inventory links every guest to the entities whose group includes it.
