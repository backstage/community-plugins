# guest-protection Specification

## Purpose

Defines how the Proxmox plugins obtain and show how a virtual machine or container is protected: its snapshots, its backup archives, and whether a backup job covers it.

## Requirements

### Requirement: Protection is read next to the details

The system SHALL expose read-only endpoints that return the snapshots, backups and backup job coverage of the guest a catalog entity refers to, of a guest of an entity's guest group, and of a guest addressed by instance and id. Each SHALL have the access rules of the details endpoint for the same address: catalog access for an entity, membership for a group member, the `proxmox.inventory.read` permission for an address. They SHALL only issue read requests to Proxmox.

#### Scenario: By entity

- **WHEN** a signed-in user requests the protection of an entity annotated with `proxmox.com/vmid: "101"`
- **THEN** the response describes guest 101

#### Scenario: Entity is not a guest

- **WHEN** the protection is requested for an entity that refers to a node, an instance or a group as a whole
- **THEN** the request fails with an input error

#### Scenario: Guest outside the group

- **WHEN** the protection of guest 300 is requested through an entity whose group consists of 101 and 102
- **THEN** the request fails with a not-found error

#### Scenario: By address without the permission

- **WHEN** a user without `proxmox.inventory.read` requests the protection by instance and id
- **THEN** the request fails with a not-allowed error and nothing is asked of Proxmox

### Requirement: Snapshots of a guest

The response SHALL list the snapshots of the guest, newest first, each with its name and, when Proxmox reports them, its time, description, parent snapshot and whether it includes the memory state. The entry Proxmox adds for the current state SHALL be left out. It SHALL make no difference whether the guest is running.

#### Scenario: Two snapshots

- **WHEN** Proxmox reports the snapshots `before-upgrade` of Monday and `clean` of Sunday, and its entry `current`
- **THEN** the response lists `before-upgrade` and then `clean`, and no `current`

#### Scenario: No snapshots

- **WHEN** Proxmox reports only the entry `current`
- **THEN** the response has an empty list of snapshots

### Requirement: Backups of a guest

The response SHALL list the backup archives of the guest found in the enabled, active backup storages of the node the guest is on, newest first, each with its storage, its time and, when Proxmox reports them, its size, format, notes, protection flag and verification state.

#### Scenario: Backups in two storages

- **WHEN** the storage `nas` holds archives of guest 101 of today and of last week and the storage `local` one of yesterday
- **THEN** the response lists the three archives in the order today, yesterday, last week, each with its storage

#### Scenario: Never backed up

- **WHEN** no backup storage holds an archive of the guest
- **THEN** the response has an empty list of backups

### Requirement: Coverage by backup jobs

The response SHALL state whether a backup job covers the guest, taken from the guests Proxmox reports as not backed up by any job. When Proxmox cannot be asked, the response SHALL NOT state either. The inventory SHALL carry the same statement for every guest that is not a template, at the cost of one request per instance, and SHALL NOT fail when it cannot be read.

#### Scenario: No job

- **WHEN** Proxmox lists guest 101 among the guests that no backup job covers
- **THEN** the protection of 101 and the inventory entry of 101 state that no backup job covers it

#### Scenario: Covered

- **WHEN** Proxmox does not list guest 102 there
- **THEN** both state that a backup job covers it

#### Scenario: Not readable

- **WHEN** the Proxmox connection is not permitted to read the backup job coverage
- **THEN** the inventory is returned without the statement

### Requirement: Parts that cannot be read are named

When the snapshots, the backup storages, a single backup storage or the backup job coverage cannot be read, the response SHALL be successful, SHALL carry what could be read, and SHALL name each part that is missing and why, without secrets. A guest that does not exist SHALL be a not-found error.

#### Scenario: One storage fails

- **WHEN** the storage `nas` cannot be read and the storage `local` can
- **THEN** the response lists the archives of `local` and names `nas` as not readable

#### Scenario: Coverage not permitted

- **WHEN** Proxmox rejects the request for the backup job coverage
- **THEN** the response lists snapshots and backups, states no coverage, and says that the coverage could not be read

### Requirement: The views show snapshots and backups

The "Proxmox" tab of a guest, the view of an opened member of a guest group and the guest page of the Proxmox page SHALL show a "Snapshots" card and a "Backups" card with the entries of the response, and SHALL warn when no backup job covers a guest that is not a template. The entity card of a guest SHALL show the time of its last backup and the same warning. The protection SHALL be loaded separately from the details, and its failure SHALL NOT affect the rest of the view.

#### Scenario: Guest with backups and snapshots

- **WHEN** the tab of a guest with two snapshots and three backups is shown
- **THEN** the "Snapshots" card lists the two snapshots and the "Backups" card the three backups, newest first

#### Scenario: No backup job

- **WHEN** no backup job covers the guest
- **THEN** the "Backups" card and the entity card warn that no backup job covers it

#### Scenario: Never backed up

- **WHEN** the guest has no backup
- **THEN** the "Backups" card says that there is no backup and the entity card shows no backup as its last one

#### Scenario: Partly readable

- **WHEN** the response names a part that could not be read
- **THEN** the card it belongs to says so next to what it shows

#### Scenario: Protection cannot be read

- **WHEN** the request for the protection fails
- **THEN** the cards say so and status, graphs and configuration are shown as before

### Requirement: The guests list shows backup job coverage

The guests list of the Proxmox page SHALL have a sortable "Backup job" column that sets the guests no backup job covers apart, and shows nothing for templates and for guests whose coverage is not known.

#### Scenario: Sorting

- **WHEN** the guests list is sorted by the "Backup job" column
- **THEN** the guests without a backup job stand together
