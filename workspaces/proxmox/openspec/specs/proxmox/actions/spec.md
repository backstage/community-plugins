## Purpose

Defines the Proxmox operations Backstage exposes as registered actions — their names, inputs, outputs, safety attributes and failure semantics — so that software templates, MCP clients and any other action consumer get the same behavior from the same contract.

## Requirements

### Requirement: Proxmox actions are published through the actions registry

The system SHALL register its actions in the Backstage actions registry under the plugin id `proxmox`, so that each action is addressable as `proxmox:<action-name>`. Every action SHALL declare a title, a description, an input schema, an output schema, and safety attributes. No action SHALL declare a secrets schema, because consumers that drive actions from software templates cannot supply secrets.

#### Scenario: Actions are discoverable

- **WHEN** the actions registry is queried for the actions of the `proxmox` plugin by an authenticated caller
- **THEN** the response lists every registered Proxmox action with its id, description and input and output schemas

#### Scenario: Anonymous invocation

- **WHEN** an action is invoked without credentials
- **THEN** the invocation is rejected as not allowed and no Proxmox request is made

#### Scenario: Input that does not match the schema

- **WHEN** an action is invoked with input missing a required field or with a field of the wrong type
- **THEN** the invocation fails with an input error naming the offending field and no Proxmox request is made

### Requirement: Every action accepts a connection selector

Every action SHALL accept an optional `connection` input naming the Proxmox instance to act on, resolved as defined by the `proxmox/connections` capability. Every action SHALL include the resolved connection's title in its output.

#### Scenario: Acting on a named instance

- **WHEN** an action is invoked with `connection` set to a configured connection's title
- **THEN** the operation is performed against that instance
- **AND** the output reports that connection's title

### Requirement: Safety attributes reflect what each action does

Read-only actions SHALL declare `readOnly: true` and `destructive: false`. Actions that create or modify resources SHALL declare `readOnly: false`. Actions that can remove or interrupt a running resource SHALL declare `destructive: true`. Actions whose repeated invocation with the same input converges on the same state SHALL declare `idempotent: true`.

#### Scenario: Read-only action in a dry run

- **WHEN** a software template containing only read-only, non-destructive Proxmox steps is dry-run
- **THEN** the dry run executes those steps

#### Scenario: Destructive action in a dry run

- **WHEN** a software template containing `proxmox:delete-vm` is dry-run
- **THEN** that step is not executed against Proxmox

### Requirement: Long-running Proxmox operations are awaited

Proxmox returns a task identifier (UPID) for operations it runs asynchronously. Actions that trigger such an operation SHALL poll the task status until it finishes or a timeout elapses, SHALL succeed only when the task's exit status is `OK`, and SHALL include the task identifier in their output. Actions SHALL accept an optional timeout and an optional flag to return as soon as the task is accepted instead of waiting. A task identifier returned by an action that did not wait SHALL remain awaitable afterwards, so several operations can be started concurrently and awaited together.

#### Scenario: Task succeeds

- **WHEN** an action triggers a Proxmox operation that completes with exit status `OK`
- **THEN** the action succeeds and its output includes the task identifier

#### Scenario: Task fails

- **WHEN** the Proxmox task finishes with a non-`OK` exit status
- **THEN** the action fails and the error message contains the Proxmox exit status

#### Scenario: Task exceeds the timeout

- **WHEN** the task has not finished before the configured timeout elapses
- **THEN** the action fails with a timeout error that includes the task identifier so the operation can be inspected in Proxmox

#### Scenario: Caller opts out of waiting

- **WHEN** an action is invoked with the wait flag disabled
- **THEN** the action returns as soon as Proxmox accepts the request, with the task identifier in its output

#### Scenario: Awaiting tasks that were started earlier

- **WHEN** several actions are invoked with the wait flag disabled and their task identifiers are then passed to the awaiting action
- **THEN** the outcome of every one of those tasks is reported

### Requirement: Proxmox API errors are reported faithfully

When the Proxmox API returns an error, the action SHALL fail with an error that preserves the HTTP status and the Proxmox message. An HTTP 403 SHALL be reported as a permission error naming the attempted operation, and an HTTP 404 SHALL be reported as a not-found error naming the missing resource.

#### Scenario: Insufficient Proxmox permissions

- **WHEN** the configured credentials lack the privilege for the requested operation and Proxmox answers 403
- **THEN** the action fails with a permission error naming the operation and the connection

#### Scenario: Unknown VM

- **WHEN** an action targets a VMID that does not exist and Proxmox answers 404
- **THEN** the action fails with a not-found error naming the VMID and node

### Requirement: Action — list nodes

`proxmox:list-nodes` SHALL return the cluster's nodes with their name, status, and CPU and memory usage. It SHALL be read-only and idempotent, and SHALL take no input beyond the connection selector.

#### Scenario: Listing nodes

- **WHEN** `proxmox:list-nodes` is invoked against a configured instance
- **THEN** the output contains one entry per node, each with at least a name and a status

### Requirement: Action — get VM

`proxmox:get-vm` SHALL return the configuration and current status of one QEMU virtual machine, identified by node and VMID. It SHALL be read-only and idempotent, and SHALL report the VM's name.

#### Scenario: Reading a VM

- **WHEN** `proxmox:get-vm` is invoked for an existing VM
- **THEN** the output contains the VMID, name, status and the VM's configuration

#### Scenario: Unknown VM

- **WHEN** the VMID does not exist
- **THEN** the action fails with a not-found error naming the VMID and node

#### Scenario: VMID belongs to a container

- **WHEN** the VMID identifies an LXC container rather than a VM
- **THEN** the action fails with a not-found error rather than returning the container

### Requirement: Action — get container

`proxmox:get-container` SHALL return the configuration and current status of one LXC container, identified by node and VMID. It SHALL be read-only and idempotent, and SHALL report the container's hostname.

#### Scenario: Reading a container

- **WHEN** `proxmox:get-container` is invoked for an existing container
- **THEN** the output contains the VMID, hostname, status and the container's configuration

#### Scenario: VMID belongs to a VM

- **WHEN** the VMID identifies a QEMU VM rather than a container
- **THEN** the action fails with a not-found error rather than returning the VM

### Requirement: Action — create VM

`proxmox:create-vm` SHALL create a QEMU virtual machine on a named node. It SHALL accept a name, and optional VMID, cores, sockets, memory, OS type, network device, disk, storage, tags, pool and description. When no VMID is given it SHALL allocate the next free VMID from Proxmox and return it. It SHALL not be idempotent.

#### Scenario: Creating a VM with an allocated VMID

- **WHEN** `proxmox:create-vm` is invoked with a name and no VMID
- **THEN** a VM with that name is created and the output reports the allocated VMID, the node and the task identifier

#### Scenario: Creating a VM with an explicit VMID

- **WHEN** `proxmox:create-vm` is invoked with a VMID that is free
- **THEN** the VM is created with that VMID

#### Scenario: VMID already in use

- **WHEN** `proxmox:create-vm` is invoked with a VMID that already exists
- **THEN** the action fails with an error stating that the VMID is already in use

### Requirement: Action — update VM configuration

`proxmox:update-vm-config` SHALL modify the configuration of an existing QEMU VM, accepting any subset of name, cores, sockets, memory, tags, description and pool, and applying only the fields provided. It SHALL be idempotent and SHALL return the VM's configuration after the update.

#### Scenario: Changing memory only

- **WHEN** `proxmox:update-vm-config` is invoked with only a memory value
- **THEN** the VM's memory is changed and its other configuration is left untouched

#### Scenario: Re-applying the same configuration

- **WHEN** the same update is invoked twice
- **THEN** both invocations succeed and the resulting configuration is the same

#### Scenario: No fields to update

- **WHEN** the action is invoked with no configuration fields
- **THEN** the action fails with an input error stating that at least one field must be provided

### Requirement: Action — set VM power state

`proxmox:set-vm-power-state` SHALL bring a QEMU virtual machine to a requested state of `start`, `stop`, `shutdown`, `reboot`, `suspend` or `resume`. It SHALL be destructive because it interrupts a running workload, and SHALL return the VM's status after the operation and whether anything changed.

#### Scenario: Starting a stopped VM

- **WHEN** the action requests `start` for a stopped VM
- **THEN** the action waits for the Proxmox task and the output reports the VM as running and changed

#### Scenario: Requesting the state a VM is already in

- **WHEN** the action requests `start` for a VM that is already running
- **THEN** the action succeeds, reports the VM as running and reports that nothing changed

### Requirement: Action — set container power state

`proxmox:set-container-power-state` SHALL bring an LXC container to a requested state of `start`, `stop`, `shutdown` or `reboot`. It SHALL NOT offer `suspend` or `resume`, which Proxmox does not support for containers. It SHALL be destructive, and SHALL return the container's status after the operation and whether anything changed.

#### Scenario: Starting a stopped container

- **WHEN** the action requests `start` for a stopped container
- **THEN** the action waits for the Proxmox task and the output reports the container as running and changed

#### Scenario: Requesting a state that does not apply to containers

- **WHEN** the action is invoked with a state of `suspend`
- **THEN** the invocation fails with an input error naming the states the action accepts, and no Proxmox request is made

### Requirement: Action — delete VM

`proxmox:delete-vm` SHALL remove a QEMU virtual machine identified by node and VMID. It SHALL be destructive. It SHALL accept an option to stop a running VM first, and without that option a running VM SHALL NOT be deleted.

#### Scenario: Deleting a stopped VM

- **WHEN** `proxmox:delete-vm` is invoked for a stopped VM
- **THEN** the VM is removed and the output reports the VMID and the task identifier

#### Scenario: Deleting a running VM without the stop option

- **WHEN** the VM is running and the stop option is not set
- **THEN** the action fails with an error stating that the VM is running, and the VM is not removed

#### Scenario: Deleting a running VM with the stop option

- **WHEN** the same call sets the stop option
- **THEN** the VM is stopped first and then removed

### Requirement: Action — delete container

`proxmox:delete-container` SHALL remove an LXC container identified by node and VMID. It SHALL be destructive. It SHALL accept an option to stop a running container first, and without that option a running container SHALL NOT be deleted.

#### Scenario: Deleting a stopped container

- **WHEN** `proxmox:delete-container` is invoked for a stopped container
- **THEN** the container is removed and the output reports the VMID and the task identifier

#### Scenario: Deleting a running container without the stop option

- **WHEN** the container is running and the stop option is not set
- **THEN** the action fails with an error stating that the container is running, and the container is not removed

### Requirement: Action — create container

`proxmox:create-container` SHALL create an LXC container on a named node, accepting a hostname, an OS template, and optional VMID, cores, memory, swap, root filesystem storage and size, network device, tags, pool, unprivileged flag and description. When no VMID is given it SHALL allocate the next free VMID and return it.

#### Scenario: Creating a container

- **WHEN** `proxmox:create-container` is invoked with a hostname and an OS template
- **THEN** the container is created and the output reports the VMID, node and task identifier

#### Scenario: Missing OS template

- **WHEN** the referenced OS template does not exist on the target storage
- **THEN** the action fails with an error naming the template

### Requirement: Action — wait for tasks

`proxmox:wait-for-tasks` SHALL accept a list of Proxmox task identifiers and wait until every one of them has finished or a timeout elapses. It SHALL determine each task's node from the task identifier itself, so callers pass only the identifiers earlier actions returned. It SHALL be read-only and idempotent. It SHALL succeed only when every task exited `OK`, and SHALL report each task's identifier, node and exit status.

#### Scenario: All tasks succeed

- **WHEN** the action is given the identifiers of three tasks that all exit `OK`
- **THEN** the action succeeds and its output reports all three as succeeded

#### Scenario: One task fails

- **WHEN** one of the given tasks finishes with a non-`OK` exit status
- **THEN** the action fails, and the error names every failed task with its exit status

#### Scenario: Several tasks fail

- **WHEN** two of the given tasks fail
- **THEN** the error names both rather than only the first

#### Scenario: A task does not finish in time

- **WHEN** a task has not finished before the timeout elapses
- **THEN** the action fails with a timeout error naming the tasks that were still running

#### Scenario: Empty list

- **WHEN** the action is invoked with an empty list of task identifiers
- **THEN** the action succeeds without making any Proxmox request

#### Scenario: Placeholders from a skipped dry-run step

- **WHEN** the list contains the placeholder values a scaffolder dry run substitutes for the outputs of steps it skipped
- **THEN** those entries are ignored rather than treated as task identifiers
- **AND** any real task identifiers in the same list are still awaited

#### Scenario: Malformed task identifier

- **WHEN** a given identifier is not a Proxmox task identifier and no node can be read from it
- **THEN** the action fails with an input error naming the offending identifier, and no task is polled

#### Scenario: Duplicate identifiers

- **WHEN** the same task identifier appears more than once in the list
- **THEN** it is reported once and polled once

### Requirement: Action — create resource pool

`proxmox:create-pool` SHALL create a Proxmox resource pool with a given id and optional comment.

#### Scenario: Creating a pool

- **WHEN** `proxmox:create-pool` is invoked with a pool id that does not exist
- **THEN** the pool is created and the output reports its id

#### Scenario: Pool already exists

- **WHEN** the pool id already exists
- **THEN** the action fails with an error stating that the pool already exists

### Requirement: Action — update resource pool

`proxmox:update-pool` SHALL modify an existing pool's comment and SHALL add named VMs or storages to it. It SHALL be idempotent and SHALL return the pool's members after the update.

#### Scenario: Updating a pool comment

- **WHEN** `proxmox:update-pool` is invoked with a new comment
- **THEN** the pool's comment is changed and its members are unchanged

#### Scenario: Adding members

- **WHEN** the action is invoked with a list of VMIDs to add
- **THEN** those VMs or containers belong to the pool afterwards and the output lists the pool's members

#### Scenario: Adding a member twice

- **WHEN** the same VMID is added in two consecutive invocations
- **THEN** both invocations succeed and the member appears once in the pool

### Requirement: Action — delete resource pool

`proxmox:delete-pool` SHALL remove a Proxmox resource pool. It SHALL be destructive. Because Proxmox refuses to remove a pool that still has members, the action SHALL fail with an error listing the members unless an option to detach them first is set, in which case members SHALL be removed from the pool before it is deleted. Deleting a pool SHALL NOT delete its member VMs, containers or storages.

#### Scenario: Deleting an empty pool

- **WHEN** `proxmox:delete-pool` is invoked for a pool with no members
- **THEN** the pool is removed and the output reports its id

#### Scenario: Deleting a pool that still has members

- **WHEN** the pool has members and the detach option is not set
- **THEN** the action fails with an error listing the members, and the pool is not removed

#### Scenario: Deleting a pool and detaching its members

- **WHEN** the same call sets the detach option
- **THEN** the members are removed from the pool, the pool is removed, and the VMs, containers and storages themselves still exist

#### Scenario: Unknown pool

- **WHEN** the pool does not exist
- **THEN** the action fails with a not-found error naming the pool

### Requirement: Action — clone VM

`proxmox:clone-vm` SHALL clone a virtual machine or template on a named node to a new virtual machine with a given name. It SHALL accept an optional VMID for the clone, allocating the next free one otherwise, and optionally whether the clone is full, a target node, a target storage, a pool and a description. It SHALL report the node the clone is on, its VMID, its name and the VMID it was cloned from. It SHALL not be idempotent.

#### Scenario: Cloning with an allocated VMID

- **WHEN** `proxmox:clone-vm` is invoked with a node, the VMID of a template and a name
- **THEN** Proxmox is asked to clone the template to the next free VMID with that name, and the output reports that VMID, the node, the source VMID and the task identifier

#### Scenario: Cloning onto another node

- **WHEN** a target node is given
- **THEN** the clone is requested for that node, the output reports it as the node of the clone, and the task is followed on the node of the source

#### Scenario: VMID already in use

- **WHEN** `proxmox:clone-vm` is invoked with a VMID for the clone that already exists
- **THEN** the action fails with an error stating that the VMID is already in use, and nothing is cloned

#### Scenario: Only what was given is sent

- **WHEN** no storage, pool, description or clone mode is given
- **THEN** none of them is sent, and Proxmox decides the clone mode

### Requirement: Creating actions report the instance

`proxmox:create-vm`, `proxmox:create-container` and `proxmox:clone-vm` SHALL report the host and port of the Proxmox instance they acted on as `instance`, in the form the `proxmox.com/instance` annotation and the addresses of the Proxmox page take, so that a template can annotate a component with the guest it created.

#### Scenario: Created guest

- **WHEN** one of these actions succeeds against the connection for `https://pve.example.com:8006`
- **THEN** its output contains `instance: pve.example.com:8006` next to the connection title

### Requirement: The VM configuration action sets up cloud-init

The action `proxmox:update-vm-config` SHALL accept the optional inputs `ciuser`, `sshKeys`, `ipconfig0`, `nameserver`, `searchdomain` and `agent`, and SHALL apply those that are given with the other changes. `sshKeys` SHALL be one or more public keys, one per line, which the action sends in the encoding Proxmox requires. `agent` SHALL enable or disable the QEMU guest agent option. The action SHALL NOT accept a password.

#### Scenario: Keys, user and network

- **WHEN** the action is invoked with `ciuser: deploy`, two public keys and `ipconfig0: ip=dhcp`
- **THEN** Proxmox is asked to set `ciuser`, `ipconfig0` and `sshkeys`, the keys percent-encoded with one key per line

#### Scenario: Only cloud-init

- **WHEN** the action is invoked with nothing but `sshKeys`
- **THEN** it is accepted as a change

#### Scenario: Guest agent

- **WHEN** the action is invoked with `agent: true`
- **THEN** Proxmox is asked to set `agent` to `1`

#### Scenario: Something that is not a public key

- **WHEN** `sshKeys` contains a line that is not a public key, such as a private key header
- **THEN** the action fails before anything is sent to Proxmox

### Requirement: Action — wait for guest addresses

The system SHALL register a read-only action `proxmox:wait-for-guest-addresses` with the inputs `node`, `vmid`, `type` (`vm`, the default, or `container`) and `timeoutSeconds` (default 300). It SHALL ask Proxmox every five seconds for the network interfaces of the guest until an address is reported that is neither loopback nor link-local, and SHALL return `ipAddress` (IPv4 when there is one), `ipAddresses` and the `connectionTitle`.

#### Scenario: Address after a while

- **WHEN** the guest agent does not answer twice and then reports `10.0.0.5/24` and `fe80::1/64`
- **THEN** the action returns `ipAddress: 10.0.0.5` and `ipAddresses: [10.0.0.5]`

#### Scenario: Only IPv6

- **WHEN** the guest reports the global address `2001:db8::5/64` and no IPv4 address
- **THEN** `ipAddress` is `2001:db8::5`

#### Scenario: Container

- **WHEN** `type` is `container`
- **THEN** the interfaces of the container are read, without the guest agent

#### Scenario: Timeout

- **WHEN** no address is reported within the timeout
- **THEN** the action fails with an error that names the guest and says what it needs, for a virtual machine the guest agent

#### Scenario: Not permitted

- **WHEN** Proxmox refuses the request
- **THEN** the action fails at once with that error

#### Scenario: Dry run

- **WHEN** a dry run hands the action the placeholder a skipped creating step leaves as `node`
- **THEN** the action succeeds without asking Proxmox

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

### Requirement: Actions that change Proxmox require a permission of the caller

Every action that is not read-only SHALL, before it sends anything to Proxmox, require a permission of whoever invokes it: `proxmox.guest.create`, `proxmox.guest.update`, `proxmox.guest.power`, `proxmox.guest.delete`, `proxmox.guest.migrate` (also for draining a node) or `proxmox.pool.manage`, by what the action does. A denied caller SHALL get a not-allowed error that names the permission.

#### Scenario: Allowed

- **WHEN** `proxmox:delete-vm` is invoked by a caller who has `proxmox.guest.delete`
- **THEN** the virtual machine is deleted

#### Scenario: Denied

- **WHEN** `proxmox:delete-vm` is invoked by a caller without `proxmox.guest.delete`
- **THEN** it fails with a not-allowed error that names the permission, and Proxmox is not asked to do anything

#### Scenario: One permission is not another

- **WHEN** a caller has `proxmox.guest.power` and not `proxmox.guest.delete`
- **THEN** `proxmox:set-vm-power-state` runs and `proxmox:delete-vm` is refused

#### Scenario: Every writing action

- **WHEN** the registered actions are listed
- **THEN** every action that is not read-only is guarded by one of these permissions, and every read-only action by a permission to read

### Requirement: A conditional decision is decided for what the action is about

When the permission is decided with conditions, the action SHALL run only if the conditions match what it is about: the guest for changing, powering, deleting and migrating a guest; the node for creating or cloning a guest and for draining; the instance for pools. What cannot be found SHALL be refused.

#### Scenario: Guest within the conditions

- **WHEN** a caller may delete guests tagged `dev`, and invokes `proxmox:delete-container` for a container tagged `dev`
- **THEN** the container is deleted

#### Scenario: Guest outside the conditions

- **WHEN** the same caller invokes it for a container tagged `prod`
- **THEN** it fails with a not-allowed error, and nothing is stopped or deleted

#### Scenario: Creating on an instance

- **WHEN** a caller may create guests on the instance `lab`, and invokes `proxmox:create-vm` with the connection of another instance
- **THEN** it fails with a not-allowed error, and nothing is created

#### Scenario: Guest that does not exist

- **WHEN** a caller with a conditional decision invokes `proxmox:delete-vm` for a VMID that does not exist
- **THEN** it fails with a not-allowed error

### Requirement: Actions that read require a permission of the caller

Every read-only action SHALL require a permission to read of whoever invokes it, before it asks Proxmox anything: `proxmox.inventory.read` for the actions that read nodes, a guest or the inventory, `proxmox.task.read` for waiting for tasks and `proxmox.guest.info.read` for waiting for addresses. The report, health, capacity and maintenance actions SHALL require the permission of what they read on top, and SHALL answer about what both cover.

#### Scenario: Which permission

- **WHEN** the registered actions are listed
- **THEN** `proxmox:list-nodes`, `proxmox:get-vm` and `proxmox:get-container` are guarded by `proxmox.inventory.read`, `proxmox:wait-for-tasks` by `proxmox.task.read` and `proxmox:wait-for-guest-addresses` by `proxmox.guest.info.read`

#### Scenario: Reading a guest without the inventory

- **WHEN** `proxmox:get-vm` is invoked by a caller without `proxmox.inventory.read`
- **THEN** it fails with a not-allowed error that names the permission, and Proxmox is not asked

#### Scenario: Report without its permission

- **WHEN** `proxmox:get-report` is invoked by a caller with `proxmox.inventory.read` and without `proxmox.report.read`
- **THEN** it fails with a not-allowed error that names `proxmox.report.read`, while `proxmox:list-guests` answers

#### Scenario: Waiting for addresses

- **WHEN** `proxmox:wait-for-guest-addresses` is invoked by a caller whose `proxmox.guest.info.read` covers the guests tagged `dev`, for a guest without that tag
- **THEN** it fails with a not-allowed error
