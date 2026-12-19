# Proposal

## Why

The lists show how busy each node is right now. They do not answer what a platform team asks before it says yes to the next request: how much has been promised on each node compared with what it has, where there is room, and when a storage will be full.

## What Changes

- **New endpoint `GET /capacity`:** per node and per instance, the CPUs and memory it has, what is assigned to its running guests and to all its guests, and what is in use; per storage, how fast it has been growing over the last month and when it will be full at that rate.
- **New "Capacity" tab** on the Proxmox page: nodes with CPU and memory commitment and the memory that is still free to assign, the totals of each instance, and storages with their growth and the day they run full, soonest first.

## Capabilities

### New Capabilities

- `proxmox/capacity`: the capacity figures, how they are computed, who sees them and how they are shown.

### Modified Capabilities

- `proxmox/inventory-page`: "Capacity" is a tab of the page.

## Impact

- `@backstage-community/plugin-proxmox-common` (minor): the capacity types.
- `@backstage-community/plugin-proxmox-backend` (minor): the endpoint. Costs what the inventory costs plus one month of usage history per storage, six at a time.
- `@backstage-community/plugin-proxmox` (minor): the tab, and `getCapacity` on the API — custom implementations of `ProxmoxApi` have to add it.
