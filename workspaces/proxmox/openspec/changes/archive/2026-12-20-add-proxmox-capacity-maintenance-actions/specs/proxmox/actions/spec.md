# Spec Delta

## ADDED Requirements

### Requirement: Action — get capacity

The system SHALL register a read-only action `proxmox:get-capacity` that answers with the capacity of the instances, nodes and storages the caller may see: what is there, what is assigned to running guests and configured for all, and for storages their growth and when they are full. It SHALL require the `proxmox.inventory.read` permission of the caller, SHALL apply a conditional decision and mark the output as limited, and with `connection` SHALL answer about that instance only.

#### Scenario: All instances

- **WHEN** the action is invoked without input
- **THEN** the output lists the instances, nodes and storages of all connections with their figures, and the warnings

#### Scenario: One connection

- **WHEN** it is invoked with `connection` naming one of two instances
- **THEN** only the instance, nodes and storages of that instance are listed

#### Scenario: Denied

- **WHEN** it is invoked with credentials that lack the permission
- **THEN** it fails with a not-allowed error, and Proxmox is not asked

### Requirement: Action — get maintenance

The system SHALL register a read-only action `proxmox:get-maintenance` that answers, for the nodes the caller may see, with the version, the running kernel, a newer installed kernel, the number of pending updates, and how many guests are on the node and run. It SHALL follow the same permission and `connection` rules as `proxmox:get-capacity`.

#### Scenario: Node waiting for a reboot

- **WHEN** a node has a newer kernel installed than it runs
- **THEN** the output names both kernels for that node

#### Scenario: One connection

- **WHEN** it is invoked with `connection` naming one of two instances
- **THEN** only the nodes of that instance are listed

#### Scenario: Limited permission

- **WHEN** the permission of the caller covers the nodes of one instance
- **THEN** only those nodes are listed, and the output is marked as limited
