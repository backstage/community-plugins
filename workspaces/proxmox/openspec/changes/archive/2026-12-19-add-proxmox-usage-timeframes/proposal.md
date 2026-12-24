# Proposal

## Why

The graphs show the last hour. That answers "what is it doing now", but not the questions capacity planning asks: is the memory of this machine growing, when did the disk fill up, is the node busier than last month. Proxmox records up to a year of history; the plugin only asks for an hour of it.

## What Changes

- **Usage history API (backend):** the history routes accept `timeframe=hour|day|week|month|year` and return what Proxmox recorded for it, at Proxmox's resolution for that timeframe. Without the parameter they return the last hour as before; anything else is rejected.
- **Timeframe selector (frontend):** the usage section of every detail view (guest, group of guests, node, instance; on the "Proxmox" tab and on the Proxmox page) gets a selector for hour, day, week, month and year. The graphs open with the last hour as before. For longer timeframes the time axis shows dates, and the graphs show what Proxmox recorded without the live points in between.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `proxmox/usage-history`: the history covers a chosen timeframe instead of only the last hour.
- `proxmox/usage-graphs`: the graphs can show longer timeframes; live values continue only the last hour.

## Impact

- `@backstage-community/plugin-proxmox-common`: new type `ProxmoxUsageTimeframe`; `ProxmoxUsageHistory.timeframe` can now be any of the five (minor; code that relied on it being the literal `'hour'` needs to widen).
- `@backstage-community/plugin-proxmox-backend`: the `timeframe` query parameter of the five usage routes (minor). The number of requests to Proxmox per read is unchanged.
- `@backstage-community/plugin-proxmox`: the selector; the history methods of the API client take an optional timeframe (minor).
