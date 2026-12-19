---
'@backstage-community/plugin-catalog-backend-module-proxmox': minor
---

Added a catalog module that ingests Proxmox VE instances, nodes, virtual machines and containers as `Resource` entities. Each type is enabled separately under `catalog.providers.proxmox`, and virtual machines and containers can be limited to those with certain tags.
