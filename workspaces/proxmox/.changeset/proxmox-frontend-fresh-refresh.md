---
'@backstage-community/plugin-proxmox': minor
---

The refresh button of the Proxmox page asks the backend for what Proxmox says right now, where the backend may otherwise answer from a read that is a few seconds old. `getInventory` of the Proxmox API takes a `fresh` option for it.
