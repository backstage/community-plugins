## Why

The backend reads from and changes Proxmox with the rights of its connection, not of the caller. Until now only the inventory, power and the writing actions asked for a permission: everything read through a catalog entity was open to whoever could read the entity, five reading actions were open to every caller, and reports, capacity, maintenance and health shared the inventory permission. A portal could not give someone the Proxmox tab of their component without also giving them its task history, addresses and backups.

## What Changes

- **BREAKING** Every route and action asks for a permission of the caller before Proxmox is asked anything. Nine read permissions are added: `proxmox.entity.read`, `proxmox.usage.read`, `proxmox.guest.info.read`, `proxmox.guest.protection.read`, `proxmox.health.read`, `proxmox.task.read`, `proxmox.report.read`, `proxmox.capacity.read`, `proxmox.maintenance.read`.
- **BREAKING** The routes below `/entities` need `proxmox.entity.read` on top of catalog access.
- **BREAKING** The reading actions `proxmox:list-nodes`, `proxmox:get-vm`, `proxmox:get-container`, `proxmox:wait-for-tasks` and `proxmox:wait-for-guest-addresses` need a permission.
- A new route says what the caller may do, and the frontend leaves out what would be refused instead of asking for it.
- The backend README lists every permission and what it guards.

Without a permission policy nothing changes, as Backstage then allows everything.

## Capabilities

### New Capabilities

- `proxmox/permissions`: the permissions of the Proxmox plugins, which of them each route and action asks for, how several are decided together, what the caller is told about them, and how the views use that.

### Modified Capabilities

- `proxmox/entity-details`: access needs `proxmox.entity.read` on top of catalog access.
- `proxmox/usage-history`: the history by entity needs `proxmox.entity.read` and `proxmox.usage.read`.
- `proxmox/actions`: the reading actions require a permission too.

## Impact

- `plugins/proxmox-common`: nine permissions, `ProxmoxAccess`.
- `plugins/proxmox-backend`: router, action guards, inventory actions, `GET /access`, README.
- `plugins/proxmox`: the hooks that read from the backend, the cards and tabs that depend on them, README.
- Adopters whose policy denies unknown permissions have to allow the new ones.
