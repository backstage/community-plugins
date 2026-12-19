---
'@backstage-community/plugin-proxmox-backend': minor
---

Added a read-only API that returns the live details of the Proxmox instance, node, virtual machine or container a catalog entity refers to through its `proxmox.com/` annotations. The entity is loaded with the caller's credentials, so the details are only available to users who may read the entity.
