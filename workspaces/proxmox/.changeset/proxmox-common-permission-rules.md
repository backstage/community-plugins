---
'@backstage-community/plugin-proxmox-common': minor
---

The permissions `proxmox.inventory.read` and `proxmox.guest.power` are now resource permissions of the type `proxmox-resource`, so that a permission policy can allow them for some resources only. Added `PROXMOX_RESOURCE_TYPE` and functions that write and read resource references.
