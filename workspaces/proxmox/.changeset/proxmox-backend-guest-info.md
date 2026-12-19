---
'@backstage-community/plugin-proxmox-backend': minor
---

Added `guest-info` routes that return the network interfaces and IP addresses of a running virtual machine or container and, through the QEMU guest agent, the hostname, operating system and kernel of a virtual machine. Asking the agent requires the Proxmox privilege `VM.GuestAgent.Audit` (`VM.Monitor` before Proxmox VE 9); without it, or without an agent, the response says why nothing is known.
