## MODIFIED Requirements

### Requirement: Actions that change Proxmox require a permission of the caller

Every action that is not read-only SHALL, before it sends anything to Proxmox, require a permission of whoever invokes it: `proxmox.guest.create`, `proxmox.guest.update`, `proxmox.guest.power`, `proxmox.guest.delete`, `proxmox.guest.migrate` (also for draining a node) or `proxmox.pool.manage`, by what the action does. A denied caller SHALL get a not-allowed error that names the permission.

#### Scenario: Allowed

- **WHEN** `proxmox:delete-vm` is invoked by a caller who has `proxmox.guest.delete`
- **THEN** the virtual machine is deleted

#### Scenario: Denied

- **WHEN** `proxmox:delete-vm` is invoked by a caller without `proxmox.guest.delete`
- **THEN** it fails with a not-allowed error that names the permission, and Proxmox is not asked to do anything

#### Scenario: One permission is not another

- **WHEN** a caller has `proxmox.guest.power` and not `proxmox.guest.delete`
- **THEN** `proxmox:set-vm-power-state` runs and `proxmox:delete-vm` is refused

#### Scenario: Every writing action

- **WHEN** the registered actions are listed
- **THEN** every action that is not read-only is guarded by one of these permissions, and every read-only action by a permission to read

## ADDED Requirements

### Requirement: Actions that read require a permission of the caller

Every read-only action SHALL require a permission to read of whoever invokes it, before it asks Proxmox anything: `proxmox.inventory.read` for the actions that read nodes, a guest or the inventory, `proxmox.task.read` for waiting for tasks and `proxmox.guest.info.read` for waiting for addresses. The report, health, capacity and maintenance actions SHALL require the permission of what they read on top, and SHALL answer about what both cover.

#### Scenario: Which permission

- **WHEN** the registered actions are listed
- **THEN** `proxmox:list-nodes`, `proxmox:get-vm` and `proxmox:get-container` are guarded by `proxmox.inventory.read`, `proxmox:wait-for-tasks` by `proxmox.task.read` and `proxmox:wait-for-guest-addresses` by `proxmox.guest.info.read`

#### Scenario: Reading a guest without the inventory

- **WHEN** `proxmox:get-vm` is invoked by a caller without `proxmox.inventory.read`
- **THEN** it fails with a not-allowed error that names the permission, and Proxmox is not asked

#### Scenario: Report without its permission

- **WHEN** `proxmox:get-report` is invoked by a caller with `proxmox.inventory.read` and without `proxmox.report.read`
- **THEN** it fails with a not-allowed error that names `proxmox.report.read`, while `proxmox:list-guests` answers

#### Scenario: Waiting for addresses

- **WHEN** `proxmox:wait-for-guest-addresses` is invoked by a caller whose `proxmox.guest.info.read` covers the guests tagged `dev`, for a guest without that tag
- **THEN** it fails with a not-allowed error
