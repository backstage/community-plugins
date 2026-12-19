---
'@backstage-community/plugin-proxmox-backend': minor
---

Added `protection` routes that return the snapshots and backup archives of a virtual machine or container and whether a backup job covers it. The inventory now says for every guest whether a backup job covers it, which takes one more request per instance and the Proxmox privilege `Sys.Audit`; without it the coverage is left out.
