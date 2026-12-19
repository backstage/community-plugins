---
'@backstage-community/plugin-proxmox-backend': minor
---

Added an inventory API that lists the instances, nodes, virtual machines and containers of all Proxmox connections and returns the details of any of them, whether or not a catalog entity refers to it. It is guarded by the new `proxmox.inventory.read` permission. Adopters with a permission policy need to allow it for the users who should see the Proxmox page.
