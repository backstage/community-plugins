# Spec Delta

## ADDED Requirements

### Requirement: Action — migrate VM

The system SHALL register an action `proxmox:migrate-vm` with the inputs `node`, `vmid`, `target` and the optional `online` and `withLocalDisks`, which asks Proxmox to migrate the virtual machine to the target node and, by default, waits for the task. Left out, `online` SHALL be true for a running virtual machine and false otherwise. The action SHALL be marked as destructive.

#### Scenario: Running VM

- **WHEN** the action is invoked for a running virtual machine without `online`
- **THEN** Proxmox is asked for an online migration to the target, and the output has the task id and the target

#### Scenario: Same node

- **WHEN** `target` is the node the virtual machine is on
- **THEN** the action fails before anything is sent to Proxmox

### Requirement: Action — migrate container

The system SHALL register an action `proxmox:migrate-container` with the inputs `node`, `vmid`, `target` and the optional `restart`, which asks Proxmox to migrate the container to the target node and, by default, waits for the task. Left out, `restart` SHALL be true for a running container, which Proxmox can only move by restarting it. The action SHALL be marked as destructive.

#### Scenario: Running container

- **WHEN** the action is invoked for a running container
- **THEN** Proxmox is asked for a restart migration to the target

#### Scenario: Stopped container

- **WHEN** the action is invoked for a stopped container
- **THEN** Proxmox is asked for a plain migration

### Requirement: Action — drain node

The system SHALL register an action `proxmox:drain-node` with the input `node` and the optional `target`, `includeStopped`, `withLocalDisks` and `timeoutSeconds`, which migrates every running guest of the node, templates excepted, to another node, one after the other, and waits for each. Without `target`, each guest SHALL go to the online node with the most free memory, counting what was already sent there. The action SHALL be marked as destructive.

#### Scenario: Two targets

- **WHEN** a node with three running guests is drained and two other nodes are online
- **THEN** every guest is migrated to one of them, and the output lists each guest with its target and task

#### Scenario: Given target

- **WHEN** `target` is given
- **THEN** every guest is migrated to that node

#### Scenario: Stopped guests

- **WHEN** `includeStopped` is not set
- **THEN** stopped guests stay where they are

#### Scenario: Nowhere to go

- **WHEN** no other node is online
- **THEN** the action fails before anything is migrated

#### Scenario: One migration fails

- **WHEN** the migration of one guest fails
- **THEN** the others are still migrated, and the action fails with an error that names the guest that stayed

#### Scenario: Nothing to do

- **WHEN** the node has no running guest
- **THEN** the action succeeds with an empty list
