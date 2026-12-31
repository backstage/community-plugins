# Spec Delta

## ADDED Requirements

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
