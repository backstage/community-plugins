# Spec Delta

## ADDED Requirements

### Requirement: Action — update container configuration

The system SHALL register an action `proxmox:update-container-config` that changes the configuration of an existing LXC container: `cores`, `memory` and `swap` in MiB, `hostname`, `tags` and `description`. Only the fields that are given SHALL be sent, at least one SHALL be required, and the output SHALL report the configuration after the change. The action SHALL be declared as not read-only, idempotent and not destructive.

#### Scenario: Only the given fields

- **WHEN** the action is invoked with `node`, `vmid` and `memory: 2048`
- **THEN** Proxmox is sent `memory` only, and the output reports the configuration read afterwards

#### Scenario: Nothing to change

- **WHEN** the action is invoked with `node` and `vmid` only
- **THEN** it fails with an input error, and Proxmox is not asked

#### Scenario: Not a container

- **WHEN** the VMID does not belong to a container on that node
- **THEN** the action fails with a not-found error

### Requirement: Deleting can be tied to the name of the guest

The actions `proxmox:delete-vm` and `proxmox:delete-container` SHALL accept an optional `expectedName`. When it is given and the guest has another name, the action SHALL fail with a conflict error that names both, and SHALL neither stop nor delete the guest. Without it the actions SHALL behave as before.

#### Scenario: The name matches

- **WHEN** `delete-vm` is invoked for VM 101 named `web-01` with `expectedName: web-01`
- **THEN** the VM is deleted

#### Scenario: Another guest has that VMID

- **WHEN** `delete-container` is invoked for container 201 named `cache-01` with `expectedName: proxy-01`
- **THEN** it fails with a conflict error that names `cache-01` and `proxy-01`, and nothing is stopped or deleted

#### Scenario: No name given

- **WHEN** a delete action is invoked without `expectedName`
- **THEN** the name of the guest is not checked
