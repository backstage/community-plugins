---
'@backstage-community/plugin-catalog-backend-module-proxmox': minor
---

The owner of an ingested virtual machine or container can now come from Proxmox: from a tag (`owner-team-a`), from "owned by …" in its description, or from its resource pool. Configure the sources under `catalog.providers.proxmox.ownership`; without it every entity keeps the configured `owner` as before.
