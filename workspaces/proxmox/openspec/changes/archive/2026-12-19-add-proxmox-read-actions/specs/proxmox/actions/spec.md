# Spec Delta

## ADDED Requirements

### Requirement: Inventory actions follow the inventory permission

The actions `proxmox:list-guests`, `proxmox:get-report` and `proxmox:get-health` SHALL require the `proxmox.inventory.read` permission of the credentials they are invoked with, and SHALL fail without reading from Proxmox when it is denied. Under a conditional decision they SHALL answer only about what the decision covers and SHALL mark their output as limited. They SHALL be read-only, and with `connection` they SHALL answer about that instance only.

#### Scenario: Denied

- **WHEN** one of the actions is invoked with credentials that lack the permission
- **THEN** it fails with a not-allowed error, and Proxmox is not asked

#### Scenario: One pool

- **WHEN** `proxmox:list-guests` is invoked with credentials whose permission covers one pool
- **THEN** only the guests of that pool are listed, and the output is marked as limited

#### Scenario: Unknown connection

- **WHEN** `connection` names no configured instance
- **THEN** the action fails with an error that lists the configured ones

### Requirement: Action — list guests

The system SHALL register an action `proxmox:list-guests` that lists the virtual machines and containers of all configured instances with their instance, kind, id, name, node, status, tags, pool and the catalog entities that refer to them. It SHALL accept the optional filters `status`, `guestType`, `node`, `pool`, `tag` and `name`, which narrow the list together, and `limit` (default 200), and SHALL say how many guests match. Templates SHALL be left out unless `includeTemplates` is set.

#### Scenario: Stopped guests

- **WHEN** the action is invoked with `status: stopped`
- **THEN** only stopped guests are listed

#### Scenario: Several filters

- **WHEN** it is invoked with `tag: prod` and `guestType: container`
- **THEN** only containers with the tag `prod` are listed

#### Scenario: More than the limit

- **WHEN** 300 guests match and the limit is 200
- **THEN** 200 are listed, and the output says that 300 match

#### Scenario: Unreachable instance

- **WHEN** one of two instances does not answer
- **THEN** the guests of the other are listed, and a warning names the unreachable one

### Requirement: Action — get report

The system SHALL register an action `proxmox:get-report` that answers with the findings of the report, the number of findings of each kind, and its warnings. With `kinds` it SHALL list only the findings of those kinds, and still count all.

#### Scenario: All findings

- **WHEN** the action is invoked without input
- **THEN** the output has every finding with its kind, its message and the guest or entity it is about

#### Scenario: Some kinds

- **WHEN** it is invoked with `kinds: [stale-backup]`
- **THEN** only those findings are listed, and the counts cover every kind

### Requirement: Action — get health

The system SHALL register an action `proxmox:get-health` that answers, for every instance, with its health level, whether its cluster has quorum, its nodes with their status and pending updates, its HA services, the health of Ceph, and what could not be read. An instance that cannot be read SHALL be listed with the error, and SHALL NOT fail the action.

#### Scenario: Healthy cluster

- **WHEN** the action is invoked for an instance whose nodes are online and that has quorum
- **THEN** the output lists the instance with the level `ok`

#### Scenario: Node offline

- **WHEN** a node of the instance is offline
- **THEN** the level is `warning`, and the node is listed as offline

#### Scenario: Unreachable instance

- **WHEN** one of two instances does not answer
- **THEN** the other is listed with its health, and the unreachable one with its error
