---
'@backstage-community/plugin-proxmox-backend': minor
---

Added routes that start, shut down, reboot and stop the virtual machine or container of a catalog entity, a guest of an entity's group, or a guest of an instance. They require the new `proxmox.guest.power` permission in addition to access to the guest, and every attempt is written to the audit log. Without a permission policy every signed-in user has this permission; deny it in your policy to keep the Proxmox views read-only. The Proxmox connection needs the `VM.PowerMgmt` privilege for this.
