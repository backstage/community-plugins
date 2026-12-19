---
'@backstage-community/plugin-proxmox-backend': minor
---

A requested virtual machine can now be logged into without opening Proxmox. `proxmox:update-vm-config` sets the cloud-init user, public SSH keys, network and DNS, and can enable the QEMU guest agent. The new read-only action `proxmox:wait-for-guest-addresses` waits until a virtual machine or container reports an IP address. The "Request a virtual machine" example template uses both.
