---
'@backstage-community/plugin-proxmox': minor
---

The card and the "Proxmox" tab now support entities that refer to several virtual machines and containers, by a list of ids in `proxmox.com/vmid` or by the new `proxmox.com/tag` and `proxmox.com/pool` annotations. They show the number of guests and their combined usage, and the tab lists the guests and opens each of them with its full details. Requires the matching version of the Proxmox backend plugin.
