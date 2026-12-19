---
'@backstage-community/plugin-proxmox-backend': minor
---

Added the read-only actions `proxmox:list-guests`, `proxmox:get-report` and `proxmox:get-health`, with an example template each, so that agents and templates can look at the inventory. They require the `proxmox.inventory.read` permission of whoever invokes them and answer only about what it covers.
