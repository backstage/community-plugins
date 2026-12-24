# instance-health Specification

## Purpose

Defines how the Proxmox plugins obtain and show the health of a Proxmox VE instance: quorum and nodes, high availability, Ceph, and pending updates.

## Requirements

### Requirement: Health is read next to the instance details

The system SHALL expose read-only endpoints that return the health of the instance a catalog entity refers to, and of an instance addressed by its host. Each SHALL have the access rules of the details endpoint for the same address: catalog access for an entity, the `proxmox.inventory.read` permission for an address. They SHALL only issue read requests to Proxmox.

#### Scenario: Entity that refers to an instance

- **WHEN** a signed-in user requests the health of an entity annotated with only `proxmox.com/instance`
- **THEN** the response describes the health of that instance

#### Scenario: Entity that refers to something else

- **WHEN** health is requested for an entity that refers to a guest, a group of guests or a node
- **THEN** the request fails with an input error

#### Scenario: By address without the permission

- **WHEN** a user without `proxmox.inventory.read` requests the health of an instance by its host
- **THEN** the request fails with a not-allowed error and nothing is asked of Proxmox

### Requirement: Quorum and nodes

The response SHALL list the nodes of the instance with the status Proxmox reports for each (online, offline or unknown), and SHALL state whether the cluster is quorate when Proxmox reports it. A standalone node SHALL be reported as not being a cluster instead of as lacking quorum.

#### Scenario: Healthy cluster

- **WHEN** Proxmox reports a quorate cluster of three online nodes
- **THEN** the response states the quorum and lists three online nodes

#### Scenario: Node down

- **WHEN** one of three nodes is offline and the cluster is quorate
- **THEN** the response lists that node as offline and the quorum as kept

#### Scenario: Standalone node

- **WHEN** the instance is a single node without a cluster
- **THEN** the response states that it is not a cluster

### Requirement: High availability

When the instance manages services with high availability, the response SHALL list them with their state and node, and SHALL name the node that manages them. When none is defined, the response SHALL say that high availability is not used.

#### Scenario: Service in error

- **WHEN** Proxmox reports the HA service `vm:100` in the state `error`
- **THEN** the response lists it with that state

#### Scenario: No services

- **WHEN** Proxmox reports no HA services
- **THEN** the response says that high availability is not used

### Requirement: Ceph

When the instance runs Ceph, the response SHALL carry the health status Ceph reports and its health checks with their severity and summary. When Ceph is not installed or not set up, the response SHALL carry no Ceph part and no warning about it.

#### Scenario: Ceph with a warning

- **WHEN** Ceph reports `HEALTH_WARN` with the check `OSD_DOWN`
- **THEN** the response carries that status and the check with its summary

#### Scenario: No Ceph

- **WHEN** Proxmox answers that Ceph is not installed
- **THEN** the response has no Ceph part and no warning

### Requirement: Pending updates

The response SHALL state for every node that is not offline how many package updates are pending, as of the last time the node refreshed its package lists, and SHALL NOT make the node refresh them. A node whose updates cannot be read SHALL have no count.

#### Scenario: Updates pending

- **WHEN** Proxmox lists twelve pending updates for a node
- **THEN** the node carries the count 12

#### Scenario: Not permitted

- **WHEN** the connection may not list the updates of the nodes
- **THEN** the nodes carry no count, and one warning says that the updates are not known and which privilege is missing

### Requirement: Parts fail on their own and add up to a level

Each part SHALL be read independently: a part that cannot be read SHALL be named in the warnings with the reason, without secrets, and SHALL NOT fail the response. The response SHALL carry an overall level: critical when the cluster is not quorate, Ceph reports an error or an HA service is in an error or fence state; warning when a node is not online, Ceph reports a warning or an HA service is being recovered; ok otherwise. Pending updates SHALL NOT change the level.

#### Scenario: Lost quorum

- **WHEN** the cluster is not quorate
- **THEN** the level is critical

#### Scenario: Node down

- **WHEN** a node is offline and everything else is fine
- **THEN** the level is warning

#### Scenario: Cluster status unreadable

- **WHEN** the cluster status cannot be read but the nodes and the HA status can
- **THEN** the response has the nodes, takes the quorum from the HA status, and names the part that could not be read

#### Scenario: Only updates pending

- **WHEN** everything is fine and updates are pending
- **THEN** the level is ok

### Requirement: The instance views show the health

The "Proxmox" tab of an entity that refers to an instance and the instance page of the Proxmox page SHALL show a "Health" card with the overall level, the quorum, the nodes that are not online, the state of high availability, the health of Ceph when present, and the pending updates per node. The card SHALL be loaded separately from the details and refreshed while the view is open, and its failure SHALL NOT affect the rest of the view. The views of guests and nodes SHALL NOT show it.

#### Scenario: Healthy cluster

- **WHEN** the page of a healthy cluster is shown
- **THEN** the card says that everything is fine, with the quorum and the updates per node

#### Scenario: Something is wrong

- **WHEN** an HA service is in error and Ceph reports a warning
- **THEN** the card shows the critical level, the service with its state, and the Ceph check with its summary

#### Scenario: Health cannot be read

- **WHEN** the request for the health fails
- **THEN** the card says so and the rest of the view is shown as before

### Requirement: A node that answers is online for the health

When the cluster reports no status for a node, or reports `unknown`, the health SHALL ask the node for its own status, and SHALL treat it as `online` if it answers and as `unknown` if it does not.

#### Scenario: Single node without a status

- **WHEN** the only node of an instance has no status in the cluster, answers, and nothing else is wrong
- **THEN** the node is listed as `online` and the level is `ok`

#### Scenario: Node that does not answer

- **WHEN** a node without a status does not answer
- **THEN** it is listed as `unknown` and the level is `warning`
