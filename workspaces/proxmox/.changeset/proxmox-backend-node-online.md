---
'@backstage-community/plugin-proxmox-backend': patch
---

A node whose status the cluster does not report is now shown as `online` when it answers for itself, instead of `unknown`. The health of an instance no longer warns about such a node.
