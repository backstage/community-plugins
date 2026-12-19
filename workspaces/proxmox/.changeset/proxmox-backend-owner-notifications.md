---
'@backstage-community/plugin-proxmox-backend': minor
---

The backend can tell the owners of Proxmox guests about their guests through Backstage notifications: on a schedule, which of their guests have no recent backup, and when `proxmox:drain-node` is about to move their guests. Both are off unless configured under `proxmox.notifications`, and need the notifications backend plugin.
