# usage-history Specification

## Purpose

Defines the backend API that returns the recent usage history of a Proxmox VE instance, node, virtual machine or container as Proxmox itself recorded it, so that frontends can draw graphs that are filled from the moment they are opened, and who may read it.

## Requirements

### Requirement: Usage history is read by entity reference

The backend SHALL offer a read operation that takes a catalog entity reference and returns the usage history of the Proxmox object the entity's `proxmox.com/` annotations refer to, resolved with the same rules as the entity details. Access SHALL be that of the entity details with `proxmox.usage.read` on top, for authenticated users and entities the caller may read. This operation SHALL NOT require the inventory permission.

#### Scenario: Entity of a virtual machine

- **WHEN** a user requests the usage history of an entity annotated with `proxmox.com/vmid: "100"` that they may read
- **THEN** the response contains the history of the virtual machine with the id 100

#### Scenario: Entity the caller may not read

- **WHEN** a user requests the usage history of an entity the catalog does not return to them
- **THEN** the request is rejected as not found and no request is sent to Proxmox

#### Scenario: Unauthenticated caller

- **WHEN** a request arrives without user credentials
- **THEN** it is rejected before the catalog or Proxmox is asked

#### Scenario: Without the usage permission

- **WHEN** a user with `proxmox.entity.read` and without `proxmox.usage.read` requests the usage history of an entity
- **THEN** the request fails with a not-allowed error that names `proxmox.usage.read`, and no request is sent to Proxmox

### Requirement: Usage history is read by inventory address

The backend SHALL offer read operations that return the usage history of an instance given its host, of a node given the instance and node name, and of a virtual machine or container given the instance and id. These operations SHALL require the `proxmox.inventory.read` permission and user credentials, and SHALL reject other callers before anything is read.

#### Scenario: Guest without a catalog entity

- **WHEN** a user with the inventory permission requests the history of the guest with the id 900 of an instance, and no catalog entity refers to it
- **THEN** the response contains the history of that guest

#### Scenario: Denied user

- **WHEN** a user without the inventory permission requests a usage history by inventory address
- **THEN** the request is rejected as not allowed and no request is sent to Proxmox

#### Scenario: Unknown resource

- **WHEN** the history of a guest id that does not exist on the instance is requested
- **THEN** the request is rejected as not found with a message that names the connection and the id

### Requirement: The history covers a chosen timeframe

A usage history SHALL consist of points in ascending order of time, at the resolution Proxmox recorded them, and SHALL state the kind of object and the timeframe it covers. A request MAY choose the timeframe: the last hour, day, week, month or year. Without a choice the history SHALL cover the last hour. Every way of reading a usage history SHALL accept the timeframe.

#### Scenario: Points are ordered

- **WHEN** a usage history is returned
- **THEN** every point has a time, and the times ascend

#### Scenario: No timeframe requested

- **WHEN** a request names no timeframe
- **THEN** the history covers the last hour and says so

#### Scenario: A week requested

- **WHEN** a request asks for the timeframe `week`
- **THEN** Proxmox is asked for the history of the last week, and the response states the timeframe `week`

#### Scenario: A week of an instance

- **WHEN** the history of an instance is requested for the timeframe `week`
- **THEN** the histories of its nodes for the last week are combined point by point

#### Scenario: Other time range requested

- **WHEN** a request asks for a time range other than the last hour, day, week, month or year
- **THEN** the request is rejected as invalid and nothing is asked of Proxmox

### Requirement: Points of a virtual machine or container

Each point of a guest SHALL carry, where Proxmox recorded them: CPU usage as a fraction of the assigned CPUs and the number of CPUs, memory used and total, disk used and total, network bytes per second in and out, and disk bytes per second read and written. A figure Proxmox did not record for a point SHALL be absent from that point rather than zero.

#### Scenario: Running guest

- **WHEN** the history of a guest that ran during the last hour is returned
- **THEN** its points carry CPU, memory, network and disk I/O figures

#### Scenario: Stopped guest

- **WHEN** the history of a guest that was stopped for the whole hour is returned
- **THEN** its points carry the totals Proxmox recorded and no usage figures

### Requirement: Points of a node

Each point of a node SHALL carry, where Proxmox recorded them: CPU usage and the number of CPUs, I/O wait, load average, memory used and total, swap used and total, root filesystem used and total, and network bytes per second in and out.

#### Scenario: Online node

- **WHEN** the history of an online node is returned
- **THEN** its points carry CPU, I/O wait, load, memory, swap, root filesystem and network figures

### Requirement: Points of an instance aggregate its nodes

The history of an instance SHALL combine the histories of its nodes point by point: CPU usage weighted by the CPUs of each node, and sums of the CPU counts, memory, swap, root filesystem and network figures. A node whose history cannot be read SHALL be left out and named in the response instead of failing the request.

#### Scenario: Two nodes

- **WHEN** the history of an instance with two nodes of 8 CPUs at 50 % and 8 CPUs at 0 % is returned
- **THEN** the point states 16 CPUs at 25 % and the sum of the memory of both nodes

#### Scenario: One node unreadable

- **WHEN** the history of one of two nodes cannot be read
- **THEN** the response contains the history of the other node and names the node that is missing

### Requirement: Missing history is not an error

When Proxmox returns no history for an existing object, the API SHALL return an empty list of points. Failures of Proxmox SHALL be reported with the connection named and without secrets, as for the entity details.

#### Scenario: No recorded history

- **WHEN** Proxmox returns no data for the history of an existing node
- **THEN** the response is successful and contains no points

#### Scenario: Unreachable instance

- **WHEN** the instance cannot be reached
- **THEN** the request fails with a message that names the connection and contains no token secret or password

### Requirement: The history API only reads

The system SHALL issue only `GET` requests to Proxmox for the usage history and SHALL NOT cache results between requests.

#### Scenario: Requests issued

- **WHEN** a usage history is requested
- **THEN** every request to Proxmox uses the `GET` method
