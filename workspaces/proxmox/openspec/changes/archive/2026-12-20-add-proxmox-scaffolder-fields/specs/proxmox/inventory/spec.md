# Spec Delta

## ADDED Requirements

### Requirement: The resource pools are listed

The system SHALL serve the resource pools of all connections at `GET /inventory/pools`, each with its connection, instance, id and comment, to callers with `proxmox.inventory.read`. A connection whose pools cannot be read SHALL be named with the reason, and the pools of the others SHALL be listed.

#### Scenario: Two connections

- **WHEN** Homelab has the pools `team-a` and `team-b` and Office has `finance`
- **THEN** the list has the three pools, each with its connection

#### Scenario: Without the permission

- **WHEN** a caller without `proxmox.inventory.read` requests the pools
- **THEN** the request is refused, and Proxmox is not asked

#### Scenario: One connection fails

- **WHEN** Office cannot be reached
- **THEN** the pools of Homelab are listed, and Office is named as unavailable with the reason

### Requirement: The container templates are listed

The system SHALL serve the container templates of all connections at `GET /inventory/os-templates` to callers with `proxmox.inventory.read`: each with its volume id, name, storage, the nodes that have the storage, and its size. It SHALL ask every storage that holds container templates once, on a node that is online. A storage that cannot be read SHALL be named with the reason, and the templates of the others SHALL be listed.

#### Scenario: Local and shared storage

- **WHEN** `local` on `pve1` holds a Debian template and the shared storage `nas` holds an Alpine template
- **THEN** both are listed, the Alpine template once with all nodes that have `nas`

#### Scenario: Storages without templates

- **WHEN** a storage holds only disk images
- **THEN** it is not asked

#### Scenario: A storage fails

- **WHEN** the content of `nas` cannot be read
- **THEN** the templates of `local` are listed, and `nas` is named as unavailable

### Requirement: Pools and templates are kept as the inventory is

What was read for the two lists SHALL be shared between callers for as long as the inventory is, and SHALL be forgotten when a Proxmox action ends.

#### Scenario: Two fields of one form

- **WHEN** two requests for the pools arrive within the time the inventory is kept
- **THEN** Proxmox is asked once

#### Scenario: After creating a pool

- **WHEN** `proxmox:create-pool` has run and the pools are requested
- **THEN** Proxmox is asked again
