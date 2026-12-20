---
'@backstage-community/plugin-proxmox-backend': minor
---

The Proxmox backend now writes audit events for more than power requests. Every action that changes Proxmox is recorded with who ran it, what it was about and how it ended, with severity `high` for deleting a guest or a pool and for emptying a node. Every refusal by a permission is recorded too, for reads as well. Reads of a guest's configuration, of what a guest reports about itself and of the inventory can be recorded with `proxmox.audit.reads: true`; the same read by the same user is recorded once per `proxmox.audit.readsRepeatSeconds` (300 by default). The README lists every event.
