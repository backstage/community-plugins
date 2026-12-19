---
'@backstage-community/plugin-proxmox-backend': minor
---

The report now says which guests have no recent backup: `stale-backup` findings for guests whose newest good backup is more than eight days old or that have none, read from every backup storage of the instance, including a Proxmox Backup Server that is attached as a storage.
