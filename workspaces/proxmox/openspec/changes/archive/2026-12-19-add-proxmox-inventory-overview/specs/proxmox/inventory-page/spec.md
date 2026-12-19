# Spec Delta

## ADDED Requirements

### Requirement: Overview is a tab of the page

The page SHALL have a first tab "Overview" at `/proxmox/overview` that summarises everything in the inventory the user may see, across all instances, without further requests. It SHALL follow the loading, refreshing and failure behaviour of the lists, and SHALL say when the user sees a part of the inventory only.

#### Scenario: Selecting the tab

- **WHEN** the user selects "Overview"
- **THEN** the address becomes `/proxmox/overview` and the summary and the node cards are shown

#### Scenario: Opening the path

- **WHEN** `/proxmox/overview` is opened directly
- **THEN** the overview is shown with its tab selected

#### Scenario: One instance unreachable

- **WHEN** one of two instances cannot be read
- **THEN** the overview shows what the other reports, counts 1 of 2 instances as reachable, and names the failed one

#### Scenario: Limited permission

- **WHEN** the permission of the user covers a part of the inventory
- **THEN** the figures are about that part, and the page says so

### Requirement: The overview shows summary cards

The overview SHALL show one card each for: nodes online of all nodes, virtual machines running of all, containers running of all, CPU in use, memory in use, storage used, and instances reachable of all. Templates SHALL NOT be counted as guests, and each storage SHALL be counted once. A figure nothing reports SHALL be shown as unavailable, not as zero. The cards for nodes, guests, storage and instances SHALL link to their lists.

#### Scenario: Guests running

- **WHEN** three containers exist and two run, and three virtual machines exist and one runs
- **THEN** the cards say "2 / 3" containers and "1 / 3" virtual machines running

#### Scenario: Node offline

- **WHEN** one of three nodes is offline
- **THEN** the card says "2 / 3" nodes online and is marked as a warning

#### Scenario: Templates

- **WHEN** a stopped template exists
- **THEN** it is in neither count

#### Scenario: Shared storage

- **WHEN** a shared storage is available on three nodes
- **THEN** its size and usage are counted once

#### Scenario: No usage figures

- **WHEN** no node reports its memory
- **THEN** the memory card says that the figure is not available

#### Scenario: Following a card

- **WHEN** the user selects the card of the containers
- **THEN** the guests list is opened, filtered to containers

### Requirement: The overview shows a card per node

Below the summary the overview SHALL show a card for every node with its name, its instance, its status with the status circle, its CPU, memory and root filesystem usage, its uptime, and how many of its guests run. Nodes that are not online SHALL come first, then by instance and name. The name SHALL link to the page of the node.

#### Scenario: Online node

- **WHEN** a node is online with 4 of 8 CPUs busy and 24 of 32 GiB memory used
- **THEN** its card shows a green circle with "online", and the usage of CPU, memory and root filesystem as bars with figures

#### Scenario: Offline node

- **WHEN** a node is offline
- **THEN** its card comes before those of the online nodes, shows a red circle with "offline", and shows its usage as unavailable

#### Scenario: Guests of the node

- **WHEN** a node has five guests of which three run
- **THEN** its card says that 3 of 5 guests run

#### Scenario: Opening a node

- **WHEN** the user selects the name on a node card
- **THEN** the page of that node is opened

#### Scenario: No nodes

- **WHEN** no instance is configured
- **THEN** the overview says so and explains where connections are configured, like the lists

## MODIFIED Requirements

### Requirement: The page lists instances, nodes and guests across all instances

The page SHALL have four list views that the user can switch between, each with its own URL: instances, nodes, storages, and virtual machines and containers. Each view SHALL show the resources of all configured instances together. Opened without a view, the page SHALL show the overview.

#### Scenario: Instances view

- **WHEN** the instances view is shown with two configured instances
- **THEN** it lists both with connection title, address, version, cluster name, the number of nodes and online nodes, and the number of virtual machines and containers

#### Scenario: Nodes view

- **WHEN** the nodes view is shown
- **THEN** it lists the nodes of all instances with name, instance, status, CPU and memory usage and uptime

#### Scenario: Storages view

- **WHEN** the storages view is shown
- **THEN** it lists the storages of all instances with name, type, contents, status, instance, nodes and usage, and marks shared storages

#### Scenario: Guests view

- **WHEN** the guests view is shown
- **THEN** it lists the virtual machines and containers of all instances with id, name, type, instance, node, status, tags, CPU and memory, and marks templates

#### Scenario: Default view

- **WHEN** the page is opened at `/proxmox`
- **THEN** the overview is shown

#### Scenario: No instance configured

- **WHEN** no Proxmox connection is configured
- **THEN** the page says so and explains where connections are configured
