# Spec Delta

## ADDED Requirements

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
- **THEN** every action that is not read-only is guarded by one of these permissions, and no read-only action is

### Requirement: A conditional decision is decided for what the action is about

When the permission is decided with conditions, the action SHALL run only if the conditions match what it is about: the guest for changing, powering, deleting and migrating a guest; the node for creating or cloning a guest and for draining; the instance for pools. What cannot be found SHALL be refused.

#### Scenario: Guest within the conditions

- **WHEN** a caller may delete guests tagged `dev`, and invokes `proxmox:delete-container` for a container tagged `dev`
- **THEN** the container is deleted

#### Scenario: Guest outside the conditions

- **WHEN** the same caller invokes it for a container tagged `prod`
- **THEN** it fails with a not-allowed error, and nothing is stopped or deleted

#### Scenario: Creating on an instance

- **WHEN** a caller may create guests on the instance `lab`, and invokes `proxmox:create-vm` with the connection of another instance
- **THEN** it fails with a not-allowed error, and nothing is created

#### Scenario: Guest that does not exist

- **WHEN** a caller with a conditional decision invokes `proxmox:delete-vm` for a VMID that does not exist
- **THEN** it fails with a not-allowed error
