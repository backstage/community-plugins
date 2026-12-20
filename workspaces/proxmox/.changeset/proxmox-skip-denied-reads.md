---
'@backstage-community/plugin-proxmox': minor
---

The Proxmox views no longer ask the backend for what the user may not read. A card or tab that needs a permission the user lacks is left out, the graphs show the live readings when the history may not be read, and a view that cannot show anything names the missing permission instead of an error with a retry.
