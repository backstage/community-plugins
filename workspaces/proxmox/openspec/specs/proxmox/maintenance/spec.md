# maintenance Specification

## Purpose

Defines the maintenance view of the Proxmox VE nodes: which nodes have package updates pending or wait for a reboot into a newer kernel, how many guests would have to move first, who sees this, and how it is shown.

## Requirements

### Requirement: Maintenance API

The Proxmox backend SHALL expose `GET /maintenance`, which answers with the time it was made and, for every node, its status, its Proxmox VE version, its uptime, the kernel it runs, the number of pending package updates, and the number of its guests and of those that run. It SHALL only read from Proxmox. What cannot be read of a node SHALL be left out and said in a warning; a node that is offline SHALL NOT be asked.

#### Scenario: Node with updates

- **WHEN** Proxmox lists 12 pending updates for a node
- **THEN** the node is reported with 12 pending updates

#### Scenario: Updates may not be read

- **WHEN** the token is not permitted to read the pending updates
- **THEN** the nodes have no number of pending updates, and one warning says which privilege is missing

#### Scenario: Offline node

- **WHEN** a node is offline
- **THEN** it is listed with its status and its guests, and nothing else is asked of it

#### Scenario: Unreachable instance

- **WHEN** one of two instances does not answer
- **THEN** the answer has the nodes of the other and a warning that names the unreachable one

### Requirement: A node that waits for a reboot is recognised

For every node the answer SHALL name the newest installed kernel when it is newer than the kernel the node runs. It SHALL NOT name one when the node runs the newest installed kernel, or when the installed kernels are not known.

#### Scenario: Newer kernel installed

- **WHEN** a node runs kernel 6.8.12-4-pve and has 6.8.12-9-pve installed
- **THEN** the node is reported with the newer kernel 6.8.12-9-pve

#### Scenario: Running the newest

- **WHEN** a node runs the newest kernel it has installed
- **THEN** no newer kernel is reported

#### Scenario: Older kernels kept

- **WHEN** a node still has older kernels installed than the one it runs
- **THEN** no newer kernel is reported

### Requirement: Maintenance follows the inventory permission

`GET /maintenance` SHALL require the `proxmox.inventory.read` permission. Under a conditional decision it SHALL list only the nodes the decision covers and SHALL be marked as limited.

#### Scenario: Denied

- **WHEN** a user without the permission asks for the maintenance view
- **THEN** the answer is 403

#### Scenario: One instance

- **WHEN** the permission of a user covers one of two instances
- **THEN** only the nodes of that instance are listed, and the answer is marked as limited

### Requirement: Maintenance tab

The Proxmox page SHALL have a "Maintenance" tab that lists the nodes with their version, the kernel they run, their pending updates, their uptime and their running guests. It SHALL mark a node that waits for a reboot and name the kernel it waits for, list those nodes first, show the warnings, and offer to read the figures again.

#### Scenario: Reboot pending

- **WHEN** a node has a newer kernel installed than it runs
- **THEN** its row says "reboot pending" and names that kernel

#### Scenario: Up to date

- **WHEN** a node has no pending updates and runs its newest kernel
- **THEN** its row says "up to date"

#### Scenario: Not allowed

- **WHEN** the backend refuses the maintenance view
- **THEN** the tab says that the permission is missing
