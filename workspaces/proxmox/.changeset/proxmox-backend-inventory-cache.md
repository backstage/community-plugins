---
'@backstage-community/plugin-proxmox-backend': minor
---

The inventory read from Proxmox is kept for 10 seconds and shared between everybody who asks, so that many open pages cost Proxmox what one does. The lists, reports, capacity and maintenance views can be that much behind changes made in Proxmox itself; changes through Backstage show at once, and `GET /inventory?fresh=true` reads now. Set `proxmox.inventory.cacheSeconds` to change the time, or to `0` for the previous behaviour.
