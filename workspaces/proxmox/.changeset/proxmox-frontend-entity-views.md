---
'@backstage-community/plugin-proxmox': minor
---

Added a card and a "Proxmox" tab to the entity page of every entity with a `proxmox.com/instance`, `proxmox.com/node` or `proxmox.com/vmid` annotation. They show the live status, resource usage and configuration of the Proxmox instance, node, virtual machine or container the entity refers to. The plugin supports the new frontend system only, is built with Backstage UI, and needs `@backstage-community/plugin-proxmox-backend`.
