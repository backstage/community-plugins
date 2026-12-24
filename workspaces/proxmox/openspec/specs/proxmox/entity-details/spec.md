# entity-details Specification

## Purpose

Defines how the live details of the Proxmox object behind a catalog entity are read: how the entity's `proxmox.com/` annotations select an instance and an object, what is returned for each kind of object, and who is allowed to read it.

## Requirements

### Requirement: Details are read by entity reference

The system SHALL expose a read-only HTTP endpoint on the `proxmox` backend plugin that takes the kind, namespace and name of a catalog entity and returns the details of the Proxmox object that entity refers to. The endpoint SHALL NOT accept a Proxmox instance, node or guest id directly, and SHALL NOT change anything in Proxmox.

#### Scenario: Details of an ingested virtual machine

- **WHEN** a signed-in user requests the details of `resource:default/pve.example.com-8006-100`, an entity annotated with `proxmox.com/instance: pve.example.com:8006` and `proxmox.com/vmid: "100"`
- **THEN** the response describes virtual machine 100 of that instance

#### Scenario: Entity without Proxmox annotations

- **WHEN** details are requested for an entity that has none of the `proxmox.com/instance`, `proxmox.com/node` and `proxmox.com/vmid` annotations
- **THEN** the request fails with a not-found error stating that the entity has no Proxmox annotations

### Requirement: Access follows catalog access

The system SHALL require the `proxmox.entity.read` permission of the caller, SHALL load the entity from the catalog with the credentials of the caller and SHALL return details only when the catalog returns the entity. Under a conditional decision the Proxmox resource the entity refers to SHALL match. Requests without user credentials SHALL be rejected.

#### Scenario: User may not read the entity

- **WHEN** a user requests details of an entity the catalog does not return to that user
- **THEN** the request fails with a not-found error and no request is sent to Proxmox

#### Scenario: Unauthenticated request

- **WHEN** the endpoint is called without credentials
- **THEN** the request is rejected as unauthenticated

#### Scenario: Without the permission

- **WHEN** a user without `proxmox.entity.read` requests details of an entity they may read in the catalog
- **THEN** the request fails with a not-allowed error that names the permission, and no request is sent to Proxmox

#### Scenario: Without the inventory permission

- **WHEN** a user with `proxmox.entity.read` and without `proxmox.inventory.read` requests details of an entity
- **THEN** the details are returned

### Requirement: Annotations select the kind of object

The system SHALL decide which object an entity refers to from its annotations: a guest when `proxmox.com/vmid` is present, otherwise a node when `proxmox.com/node` is present, otherwise the instance when `proxmox.com/instance` is present. This SHALL apply to entities of any kind, not only to entities created by the catalog module.

#### Scenario: Hand-annotated component

- **WHEN** a `Component` entity written by an adopter carries `proxmox.com/vmid: "101"`
- **THEN** the details of guest 101 are returned exactly as for an ingested entity

#### Scenario: Node entity

- **WHEN** an entity carries `proxmox.com/node: pve1` and no `proxmox.com/vmid`
- **THEN** the details of node `pve1` are returned

#### Scenario: Instance entity

- **WHEN** an entity carries only `proxmox.com/instance`
- **THEN** the details of that instance are returned

#### Scenario: Invalid guest id

- **WHEN** `proxmox.com/vmid` is not a positive integer
- **THEN** the request fails with an input error naming the annotation and its value

### Requirement: The instance annotation selects the connection

The system SHALL select the Proxmox connection by matching `proxmox.com/instance` against the host or title of the connections offered to the `proxmox` plugin. When the annotation is absent and exactly one connection is configured, that connection SHALL be used.

#### Scenario: Instance given by host

- **WHEN** an entity carries `proxmox.com/instance: pve.example.com:8006` and a connection with that host is configured
- **THEN** that connection is used

#### Scenario: Instance omitted with a single connection

- **WHEN** a hand-annotated entity carries only `proxmox.com/vmid` and one connection is configured
- **THEN** that connection is used

#### Scenario: Instance omitted with several connections

- **WHEN** an entity carries no `proxmox.com/instance` and two connections are configured
- **THEN** the request fails with an input error that lists the configured connections and asks for the annotation

#### Scenario: Unknown instance

- **WHEN** `proxmox.com/instance` matches no configured connection
- **THEN** the request fails with a not-found error naming the annotation value

### Requirement: Guests are located by id

The system SHALL determine whether a guest id belongs to a virtual machine or a container, and on which node it currently runs, from the instance's inventory. A `proxmox.com/node` annotation on a guest entity SHALL NOT be required and SHALL NOT override the inventory.

#### Scenario: Guest migrated since the entity was written

- **WHEN** an entity carries `proxmox.com/vmid: "100"` and `proxmox.com/node: pve1`, and guest 100 now runs on `pve2`
- **THEN** the details are read from `pve2` and report `pve2` as the node

#### Scenario: Guest no longer exists

- **WHEN** the instance has no guest with the annotated id
- **THEN** the request fails with a not-found error naming the guest id and the connection

### Requirement: Details of a virtual machine or container

For a guest the system SHALL return whether it is a virtual machine or a container, its id, name, node, whether it is a template, its tags, its current status, its current resource usage and limits (CPU, memory, disk, network, uptime) as Proxmox reports them, and its complete configuration as Proxmox reports it.

#### Scenario: Running virtual machine

- **WHEN** details of a running virtual machine are requested
- **THEN** the response has type `vm`, status `running`, the usage figures and every key of the VM configuration

#### Scenario: Stopped container

- **WHEN** details of a stopped container are requested
- **THEN** the response has type `container`, status `stopped` and the complete container configuration

### Requirement: Details of a node

For a node the system SHALL return its name, whether it is online, its software and kernel versions, CPU model and count, its current CPU, memory, swap and root filesystem usage, load and uptime, and the list of virtual machines and containers on it with their id, name, type and status.

#### Scenario: Online node

- **WHEN** details of an online node are requested
- **THEN** the response has type `node`, status `online`, the usage figures and the guests of that node

#### Scenario: Offline node

- **WHEN** the node is known to the instance but offline
- **THEN** the response has type `node` and status `offline`, includes the guests of that node, and omits the figures that cannot be read

#### Scenario: Unknown node

- **WHEN** the instance has no node with the annotated name
- **THEN** the request fails with a not-found error naming the node and the connection

### Requirement: Details of an instance

For an instance the system SHALL return the connection title, the Proxmox VE version, the cluster name when the instance is a cluster, the nodes with their status and usage, and the number of virtual machines and containers.

#### Scenario: Single node installation

- **WHEN** details of a standalone instance are requested
- **THEN** the response has type `instance`, the version, one node and the guest counts, and no cluster name

### Requirement: Responses identify the object and never contain secrets

Every response SHALL include the title of the connection that was used, the host of the instance and a link to the object in the Proxmox web interface. Responses and error messages SHALL NOT contain token secrets, passwords, tickets or CSRF tokens.

#### Scenario: Link to the web interface

- **WHEN** details of container 201 on `https://pve.example.com:8006` are returned
- **THEN** the response contains a link that opens container 201 in that web interface

#### Scenario: Proxmox rejects the credentials

- **WHEN** Proxmox rejects the configured credentials
- **THEN** the request fails with an error that names the connection and contains no secret material

### Requirement: Proxmox failures are reported faithfully

When Proxmox cannot be reached or answers with an error, the system SHALL fail the request with an error that states the connection and the reason, using the same error mapping as the Proxmox actions.

#### Scenario: Instance unreachable

- **WHEN** the instance does not respond
- **THEN** the request fails with an error naming the connection and stating that it could not be reached

#### Scenario: Credentials lack permission

- **WHEN** the configured credentials may not read the object
- **THEN** the request fails with a not-allowed error naming the connection
