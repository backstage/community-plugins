---
'@backstage-community/plugin-proxmox': minor
---

Added a "Power" menu to the entity card, the "Proxmox" tab and the guest pages of the Proxmox page, to start, shut down, reboot and stop a virtual machine or container. Interrupting a guest asks for confirmation. The menu is shown to users with the new `proxmox.guest.power` permission; without a permission policy that is every signed-in user. Requires the matching version of the Proxmox backend plugin.
