---
'@backstage-community/plugin-proxmox-common': minor
---

Added `ProxmoxUsageTimeframe` and `PROXMOX_USAGE_TIMEFRAMES`. The `timeframe` of a `ProxmoxUsageHistory` can now be `hour`, `day`, `week`, `month` or `year`; code that relied on it being `hour` has to handle the others.
