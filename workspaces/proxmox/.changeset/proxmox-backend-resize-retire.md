---
'@backstage-community/plugin-proxmox-backend': minor
---

Added the action `proxmox:update-container-config`, which changes cores, memory, swap, hostname, tags and description of a container. `proxmox:delete-vm` and `proxmox:delete-container` accept `expectedName` and then refuse to delete a guest with another name. `proxmox:update-vm-config` also reports the `instance`. New example templates resize and retire a virtual machine or a container.
