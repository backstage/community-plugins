---
'@backstage-community/plugin-proxmox-backend': minor
---

Added `GET /reports`, a report of where Proxmox and the catalog have drifted apart and which guests hold resources they do not use: guests without a catalog entity, entities that point at a guest, node or instance that does not exist, stopped guests with disk space, oversized guests and guests without a backup job. It follows the `proxmox.inventory.read` permission.
