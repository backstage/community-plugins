# Spec Delta

## MODIFIED Requirements

### Requirement: The page lists instances, nodes and guests across all instances

The page SHALL have four views that the user can switch between, each with its own URL: instances, nodes, storages, and virtual machines and containers. Each view SHALL show the resources of all configured instances together.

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
- **THEN** the guests view is shown

#### Scenario: No instance configured

- **WHEN** no Proxmox connection is configured
- **THEN** the page says so and explains where connections are configured

## ADDED Requirements

### Requirement: Storages show how full they are

The storages view SHALL show the usage of each storage as a bar with the percentage, with the used and total size available, and SHALL be sortable by how full the storages are. A storage without sizes SHALL be shown without a bar. The view SHALL be filterable by instance, node and status and by a text search over the name; the node filter SHALL keep a shared storage when any of its nodes is selected.

#### Scenario: Fullest first

- **WHEN** the user sorts the storages view by usage, descending
- **THEN** the storage with the highest share of used space is listed first

#### Scenario: Storage without sizes

- **WHEN** a storage reports no sizes
- **THEN** its row shows that the usage is unavailable instead of an empty bar

#### Scenario: Node filter and shared storages

- **WHEN** the user selects the node `pve2` and the shared storage `nfs` is reported by `pve1` and `pve2`
- **THEN** `nfs` is listed together with the local storages of `pve2`

#### Scenario: Backend without storages

- **WHEN** the backend plugin is older and its inventory carries no storages
- **THEN** the storages view is empty and the other views work as before
