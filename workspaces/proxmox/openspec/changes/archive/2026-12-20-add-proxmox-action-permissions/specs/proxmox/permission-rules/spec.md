# Spec Delta

## ADDED Requirements

### Requirement: The permissions of the writing actions belong to the resource type

The permissions `proxmox.guest.create`, `proxmox.guest.update`, `proxmox.guest.delete`, `proxmox.guest.migrate` and `proxmox.pool.manage` SHALL be permissions of the `proxmox-resource` type, registered with the same rules as `proxmox.inventory.read` and `proxmox.guest.power`, so that a policy can answer each with conditions.

#### Scenario: Registered

- **WHEN** the backend starts
- **THEN** the resource type lists the seven Proxmox permissions

#### Scenario: Conditions for a new permission

- **WHEN** a policy answers `proxmox.guest.delete` with the condition "has the tag `dev`"
- **THEN** the decision is applied to the guest an action is about
