# capacity Specification

## Purpose

Defines the capacity view of the Proxmox VE instances: how much CPU and memory is promised to guests compared with what the nodes have, how fast the storages fill up, who sees these figures, and how they are shown.

## Requirements

### Requirement: Capacity API

The Proxmox backend SHALL expose `GET /capacity`, which answers with the time it was made and, for every node, its CPUs and memory, the CPUs and memory assigned to its running guests and to all its guests, and the number of each. Templates SHALL NOT count. It SHALL have the same figures summed up for every instance. It SHALL only read from Proxmox. An instance that cannot be read SHALL be named in a warning.

#### Scenario: Overcommitted node

- **WHEN** a node with 8 CPUs has three running guests with 4 CPUs each and a stopped one with 2
- **THEN** the node has 12 CPUs assigned to running guests and 14 to all

#### Scenario: Template

- **WHEN** a node has a template with 4 CPUs
- **THEN** the template adds nothing to the node

#### Scenario: Instance

- **WHEN** an instance has two nodes
- **THEN** its figures are the sums of both

#### Scenario: Unreachable instance

- **WHEN** one of two instances does not answer
- **THEN** the answer has the figures of the other and a warning that names the unreachable one

### Requirement: Storages have a forecast

The answer SHALL list every storage that reports its size, with its usage, how much it grew per day over the last month, and when it will be full at that rate. The growth SHALL be the trend of the recorded usage; it SHALL be left out when less than three days are recorded, and the day it is full SHALL be left out when the storage does not grow. A shared storage SHALL be read once. A history that cannot be read SHALL NOT fail the answer.

#### Scenario: Growing storage

- **WHEN** a storage of 100 GiB holds 70 GiB and grew by 1 GiB a day over the month
- **THEN** it is reported with that growth and as full in 30 days

#### Scenario: Shrinking storage

- **WHEN** the usage of a storage went down over the month
- **THEN** it has a negative growth and no day it is full

#### Scenario: New storage

- **WHEN** a storage has recorded two days
- **THEN** it has neither growth nor a day it is full

#### Scenario: Unreadable history

- **WHEN** the history of one storage cannot be read
- **THEN** that storage is listed without forecast, and a warning says so

### Requirement: Capacity follows the inventory permission

`GET /capacity` SHALL require the `proxmox.inventory.read` permission. Under a conditional decision it SHALL list only the instances, nodes and storages the decision covers, and SHALL be marked as limited. The figures of a node SHALL be about all its guests.

#### Scenario: Denied

- **WHEN** a user without the permission asks for the capacity
- **THEN** the answer is 403

#### Scenario: One instance

- **WHEN** the permission of a user covers one of two instances
- **THEN** only that instance, its nodes and its storages are listed, and the answer is marked as limited

### Requirement: Capacity tab

The Proxmox page SHALL have a "Capacity" tab that shows, per node, the CPUs assigned to running guests as a ratio of its CPUs, the memory assigned to them as a share of its memory, and the memory that is free to assign; the same for each instance with more than one node. It SHALL mark a node with more memory assigned than it has, show the warnings, and offer to read the figures again.

#### Scenario: Nodes

- **WHEN** a node with 8 CPUs and 64 GiB has 12 CPUs and 48 GiB assigned to running guests
- **THEN** its row shows 1.5 : 1 for CPU, 75 % for memory and 16 GiB free to assign

#### Scenario: Overcommitted memory

- **WHEN** a node has more memory assigned to running guests than it has
- **THEN** its row says "overcommitted"

#### Scenario: Not allowed

- **WHEN** the backend refuses the capacity
- **THEN** the tab says that the permission is missing

### Requirement: The Capacity tab lists the storages by when they are full

The "Capacity" tab SHALL list the storages with their usage, their growth per day and when they are full, soonest first, and SHALL mark a storage that is full within 30 days.

#### Scenario: Storage about to be full

- **WHEN** a storage is full in 12 days
- **THEN** its row says so and is marked, and it is listed before a storage that is full in a year

#### Scenario: No forecast

- **WHEN** a storage does not grow
- **THEN** its row says that it is not growing
