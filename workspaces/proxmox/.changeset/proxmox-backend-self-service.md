---
'@backstage-community/plugin-proxmox-backend': minor
---

Added the action `proxmox:clone-vm`, which clones a virtual machine or template to a new virtual machine. `proxmox:create-vm`, `proxmox:create-container` and `proxmox:clone-vm` now also report `instance`, the host and port of the Proxmox instance, so that a software template can annotate a component with the guest it created. The repository has two example self-service templates that do this: "Request a virtual machine" and "Request a container".
