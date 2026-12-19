---
'@backstage-community/plugin-proxmox': minor
---

Added a "Proxmox" page to the main navigation with the inventory of all connected Proxmox instances. It lists all virtual machines, containers, nodes and instances, with a filter bar for the instance, node, type, status and tags, and opens a details page for every resource, also for those without a catalog entity. The page requires the new `proxmox.inventory.read` permission; adopters with a permission policy need to allow it for the users who should see the page.
