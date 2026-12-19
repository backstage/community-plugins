---
'@backstage-community/plugin-proxmox-node': minor
---

Added permission rules and conditions for permission policies: `proxmoxConditions.isInstance`, `isInPool`, `hasTag` and `isKind`, and `createProxmoxConditionalDecision`. A policy can use them to limit the Proxmox permissions to an instance, a resource pool, a tag or a kind of resource.
