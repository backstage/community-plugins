---
'@backstage-community/plugin-proxmox-backend': minor
---

The Proxmox permissions can be decided with conditions. The inventory then lists only the resources that match, routes for a single instance, node or guest are refused for anything else, and power requests are served only for guests that match. Plain allow and deny decisions work as before.
