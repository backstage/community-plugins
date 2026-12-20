---
'@backstage-community/plugin-proxmox-backend': minor
'@backstage-community/plugin-proxmox-common': minor
---

**BREAKING**: Every route and action of the Proxmox backend now asks for a permission of its own.

- The Proxmox card and tab of a catalog entity need the new `proxmox.entity.read` permission. Before, everyone who could read the entity could see them.
- What is shown next to the details needs a permission on top: `proxmox.usage.read` for the usage history, `proxmox.guest.info.read` for what a guest reports about itself, `proxmox.guest.protection.read` for snapshots and backups, `proxmox.task.read` for tasks and `proxmox.health.read` for the health of an instance.
- Reports, capacity and maintenance need `proxmox.report.read`, `proxmox.capacity.read` and `proxmox.maintenance.read` on top of `proxmox.inventory.read`, on the Proxmox page and in the `proxmox:get-report`, `proxmox:get-capacity`, `proxmox:get-maintenance` and `proxmox:get-health` actions.
- The actions that only read are no longer open to every caller: `proxmox:list-nodes`, `proxmox:get-vm` and `proxmox:get-container` need `proxmox.inventory.read`, `proxmox:wait-for-tasks` needs `proxmox.task.read` and `proxmox:wait-for-guest-addresses` needs `proxmox.guest.info.read`.

Nothing changes without a permission policy, which allows everything. If your policy denies permissions it does not know, allow the new ones for the users who should keep what they see today: at least `proxmox.entity.read` and the read permissions next to it for everyone who looks at catalog entities, and `proxmox.task.read` and `proxmox.guest.info.read` for whoever runs templates that wait for a guest. All permissions can be allowed for some resources only, with the same conditions as before. The backend README lists every permission and what it guards.

The new `GET /access` route says what the signed-in user may do, for a view to leave out what would be refused.
