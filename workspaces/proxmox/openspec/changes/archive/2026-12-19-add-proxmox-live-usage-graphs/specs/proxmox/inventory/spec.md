# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
