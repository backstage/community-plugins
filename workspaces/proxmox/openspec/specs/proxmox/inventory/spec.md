# inventory Specification

## Purpose

Defines the backend API that gives a view across all configured Proxmox VE connections — their instances, nodes, virtual machines and containers — and the details of any single one of them, independent of the catalog, and the permission that guards it.

## Requirements

### Requirement: A dedicated permission guards the inventory

The system SHALL define a resource permission named `proxmox.inventory.read` of the resource type `proxmox-resource`, SHALL make it known to the permission framework, and SHALL obtain the decision for the calling user on every request to the inventory API before contacting Proxmox. A denial SHALL reject the request; a conditional decision SHALL limit it to the resources that match. The API SHALL accept user credentials only.

#### Scenario: Allowed user

- **WHEN** a user for whom the permission is allowed requests the inventory
- **THEN** the inventory is returned

#### Scenario: Denied user

- **WHEN** a user for whom the permission is denied requests the inventory or the details of a resource
- **THEN** the request is rejected as not allowed and no request is made to Proxmox

#### Scenario: Unauthenticated request

- **WHEN** a request carries no user credentials
- **THEN** it is rejected and no request is made to Proxmox

#### Scenario: No permission policy installed

- **WHEN** the Backstage instance has no permission policy
- **THEN** the permission is allowed, as for every Backstage permission

#### Scenario: Entity details are not affected

- **WHEN** a user for whom the permission is denied requests the entity details of an entity they may read
- **THEN** the entity details are returned as before

#### Scenario: Conditional decision

- **WHEN** the decision for a user is conditional
- **THEN** the inventory and its single resources are limited to what matches the conditions, and the entity details of entities the user may read are returned as before

### Requirement: The inventory spans all connections

The system SHALL return, in one response, every Proxmox connection offered to the Proxmox plugin, with the nodes, virtual machines and containers of each. Every node and guest SHALL identify the connection it belongs to.

#### Scenario: Two connections

- **WHEN** two connections are configured, with two and one nodes
- **THEN** the response lists two instances, three nodes and the guests of both, each node and guest naming its instance

#### Scenario: No connection

- **WHEN** no connection is configured
- **THEN** the response contains no instances, nodes or guests and is not an error

### Requirement: Instances are summarized

For each connection the inventory SHALL state the connection title, its host, a link to its web interface, the Proxmox VE version, the cluster name when it is a cluster, and the numbers of nodes, online nodes, virtual machines and containers.

#### Scenario: Cluster

- **WHEN** a connection is a cluster named `lab` with three nodes of which two are online
- **THEN** its instance entry states the cluster name `lab`, three nodes and two online nodes

#### Scenario: Standalone node

- **WHEN** a connection is a standalone node
- **THEN** its instance entry has no cluster name

### Requirement: Nodes and guests carry what the lists need

Each node SHALL carry its name, status, CPU count and usage, memory usage, root filesystem usage and uptime. Each guest SHALL carry its id, name, type (virtual machine or container), node, status, whether it is a template, its tags, CPU count and usage, memory usage, disk usage and uptime. Figures Proxmox does not report SHALL be left out rather than reported as zero.

#### Scenario: Running virtual machine

- **WHEN** the inventory contains a running virtual machine
- **THEN** its entry carries the type, node, status `running`, tags, CPU and memory usage and uptime

#### Scenario: Offline node

- **WHEN** a node is offline
- **THEN** its entry carries the status `offline` and no usage figures

#### Scenario: Running container

- **WHEN** the inventory contains a running container whose root disk is 2 GiB of 8 GiB used
- **THEN** its entry carries that disk usage

#### Scenario: Virtual machine without disk usage

- **WHEN** Proxmox reports a disk usage of zero with a total for a virtual machine
- **THEN** its entry carries no disk usage

### Requirement: One failing connection does not hide the others

When a connection cannot be read, the system SHALL still return the inventory of the other connections, SHALL list the failing connection with the reason of the failure, and SHALL NOT include secrets in that reason.

#### Scenario: One of two instances is unreachable

- **WHEN** one of two connections cannot be reached
- **THEN** the response contains the nodes and guests of the reachable one, and the instance entry of the other states that it could not be reached

#### Scenario: Rejected credentials

- **WHEN** Proxmox rejects the credentials of a connection
- **THEN** the instance entry states that, names the connection, and contains no secret

### Requirement: Resources link to their catalog entities

Each instance, node and guest in the inventory and in the details SHALL list the catalog entities that refer to it through the `proxmox.com/` annotations, limited to entities the calling user may read. A resource without such an entity SHALL be returned all the same, with an empty list.

#### Scenario: Ingested guest

- **WHEN** a guest was ingested by the catalog module
- **THEN** its entry lists the reference of that entity

#### Scenario: Guest referenced by two entities

- **WHEN** an ingested `Resource` and a hand-annotated `Component` both refer to a guest
- **THEN** its entry lists both references

#### Scenario: Guest without an entity

- **WHEN** no entity refers to a guest
- **THEN** the guest is part of the inventory with an empty list of entities

#### Scenario: Entity the user may not read

- **WHEN** the only entity that refers to a guest is not readable by the calling user
- **THEN** the guest is returned with an empty list of entities

#### Scenario: Entity without an instance annotation

- **WHEN** an entity has a guest id but no instance annotation
- **THEN** it is matched to the guest only when exactly one connection is configured

### Requirement: Details of a single resource are read without an entity

The system SHALL return the details of an instance, of a node, and of a guest addressed by the instance host and, for nodes and guests, the node name or guest id. The details SHALL be the same as the entity details API returns for an entity that refers to that resource.

#### Scenario: Guest without an entity

- **WHEN** the details of guest `105` on instance `pve.example.com:8006` are requested and no entity refers to it
- **THEN** its status, usage and complete configuration are returned

#### Scenario: Node

- **WHEN** the details of node `pve1` on an instance are requested
- **THEN** its status, versions, usage and guests are returned

#### Scenario: Unknown instance

- **WHEN** the instance in the request matches no connection
- **THEN** the request fails as not found, naming the instance

#### Scenario: Unknown guest

- **WHEN** the instance has no guest with the requested id
- **THEN** the request fails as not found, naming the connection and the id

### Requirement: The inventory API only reads

The system SHALL issue only read requests to Proxmox for the inventory API.

#### Scenario: Requests issued

- **WHEN** the inventory is requested
- **THEN** every request to Proxmox uses the `GET` method

### Requirement: Instances carry aggregated usage

For each connection the inventory SHALL state the usage aggregated over the nodes that report it: the CPU count, the CPU usage weighted by the CPUs of each node, the memory used and total, and the storage used and total, counting a shared storage once. Aggregates for which no node reports a figure SHALL be left out.

#### Scenario: Aggregated usage

- **WHEN** a connection has one node with 8 CPUs at 50 % and 32 GiB of memory, and one with 8 CPUs at 0 % and 32 GiB
- **THEN** its instance entry states 16 CPUs at 25 % and 64 GiB of memory in total

#### Scenario: Shared storage

- **WHEN** two nodes report the same shared storage of 1 TiB
- **THEN** the storage total of the instance counts it once

#### Scenario: Unreadable connection

- **WHEN** a connection cannot be read
- **THEN** its instance entry carries no usage figures

### Requirement: Storages are listed with their usage

The inventory SHALL list the storages of every connection that could be read, each with its name, its instance, the nodes that have it, whether it is shared, its type, the kinds of content it holds, its status, and its used and total size where Proxmox reports them. A shared storage SHALL be listed once, with all nodes that report it. Listing storages SHALL NOT cost an additional request to Proxmox.

#### Scenario: Local storages

- **WHEN** the nodes `pve1` and `pve2` each have a storage `local` that is not shared
- **THEN** the inventory lists two storages named `local`, one for each node

#### Scenario: Shared storage

- **WHEN** both nodes report the shared storage `nfs` with 200 of 1024 GiB used
- **THEN** the inventory lists `nfs` once, with both nodes and 200 of 1024 GiB used

#### Scenario: Storage that is not available

- **WHEN** Proxmox reports a storage without status and sizes
- **THEN** it is listed with the status `unknown` and without sizes

#### Scenario: Shared storage that one node cannot reach

- **WHEN** a shared storage is available on one node and not on another
- **THEN** it is listed once, with a status that says that it is not available everywhere

#### Scenario: Failing connection

- **WHEN** one of two connections cannot be read
- **THEN** the storages of the other are listed

### Requirement: A node that answers is online

When the cluster reports no status for a node, or reports `unknown`, the system SHALL report the node as `online` if the node answers a request for its own status, and as `unknown` if it does not. A status the cluster reports SHALL be passed on unchanged. This SHALL hold for the inventory and for the details of a single node.

#### Scenario: Node without a status answers

- **WHEN** the cluster lists a node without a status and the node answers with its figures
- **THEN** the inventory lists the node as `online` with those figures, and counts it among the online nodes of its instance

#### Scenario: Node without a status does not answer

- **WHEN** the cluster lists a node without a status and the node refuses or does not answer
- **THEN** the node is listed as `unknown`

#### Scenario: Offline node

- **WHEN** the cluster reports a node as `offline`
- **THEN** it is listed as `offline` and is not asked

#### Scenario: Page of the node

- **WHEN** the details of a node without a status are read and the node answers
- **THEN** the details say `online`

### Requirement: Guests carry the owners of their entities

The inventory SHALL list for every guest the owners of the catalog entities that refer to it, as full entity references, each once. The owner SHALL be taken from the `ownedBy` relation of an entity and, without one, from its `spec.owner`, read as a group in the namespace of the entity unless it says otherwise. A guest without an entity, and an inventory read without the catalog, SHALL have no owners.

#### Scenario: Ingested guest

- **WHEN** a guest has a catalog entity that is owned by `group:default/team-a`
- **THEN** the guest lists `group:default/team-a` as its owner

#### Scenario: Two entities, two owners

- **WHEN** a guest is referred to by a resource owned by `group:default/ops` and by a component whose group includes it, owned by `group:default/shop`
- **THEN** the guest lists both

#### Scenario: Shorthand owner

- **WHEN** an entity has no relations and its `spec.owner` is `team-a`
- **THEN** the owner is `group:default/team-a`

#### Scenario: Guest without an entity

- **WHEN** no entity refers to a guest
- **THEN** its list of owners is empty

### Requirement: What was read from Proxmox is shared for a short time

The system SHALL keep what it read from Proxmox for the inventory, per connection, for `proxmox.inventory.cacheSeconds` (10 by default; `0` turns it off) and SHALL answer requests in that time from it, whoever asks. Requests that arrive during a read SHALL share that read. A read that failed SHALL NOT be kept. The permission decision and the catalog entities of the caller SHALL be applied per request and SHALL NOT be kept.

#### Scenario: Two users within the time

- **WHEN** two users request the inventory within the configured time
- **THEN** Proxmox is asked once, and each user sees the entities and resources they may see

#### Scenario: After the time

- **WHEN** the inventory is requested after the configured time has passed
- **THEN** Proxmox is asked again

#### Scenario: At the same moment

- **WHEN** two requests arrive while Proxmox is being asked
- **THEN** Proxmox is asked once

#### Scenario: Unreachable instance

- **WHEN** an instance could not be read
- **THEN** the next request asks it again

#### Scenario: Turned off

- **WHEN** `proxmox.inventory.cacheSeconds` is `0`
- **THEN** every request asks Proxmox

### Requirement: A fresh read can be asked for, and follows changes through Backstage

`GET /inventory?fresh=true` SHALL read from Proxmox whatever is kept, and SHALL keep the new answer. A power action through the plugin and every Proxmox scaffolder action SHALL make the system forget what it kept when they end.

#### Scenario: Fresh

- **WHEN** the inventory is requested with `fresh=true` right after another request
- **THEN** Proxmox is asked again

#### Scenario: After a power action

- **WHEN** a guest is started through the plugin and the inventory is requested right after
- **THEN** Proxmox is asked again

#### Scenario: After a scaffolder action

- **WHEN** `proxmox:create-vm` has run and the inventory is requested right after
- **THEN** Proxmox is asked again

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
