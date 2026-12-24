# reports Specification

## Purpose

Defines the report that points out where the Proxmox VE instances and the catalog have drifted apart and where guests hold resources they do not use: which findings there are, when a resource counts, who sees them, and how they are shown.

## Requirements

### Requirement: Report API

The Proxmox backend SHALL expose `GET /reports`, which answers with the time the report was made and a list of findings, each with its kind, the instance it is about, and the guest or the entity it is about. It SHALL only read from Proxmox and the catalog. An instance that cannot be read SHALL be named in a warning, and the findings of the others SHALL still be reported.

#### Scenario: Findings of several kinds

- **WHEN** an instance has a guest without an entity and a guest without a backup job
- **THEN** the report has a finding of the kind `no-entity` for the first and one of the kind `no-backup-job` for the second

#### Scenario: Unreachable instance

- **WHEN** one of two instances does not answer
- **THEN** the report has the findings of the other and a warning that names the unreachable one

### Requirement: Guests without a catalog entity are reported

The report SHALL have a `no-entity` finding for every guest that is not a template and that no catalog entity refers to, neither by its id nor through a tag or pool selector. When the catalog cannot be asked, the report SHALL have no such findings and a warning that says so.

#### Scenario: Guest nobody refers to

- **WHEN** guest 103 has no entity and guest 101 is named by a component
- **THEN** only 103 is reported

#### Scenario: Guest covered by a selector

- **WHEN** an entity selects the pool a guest is in
- **THEN** the guest is not reported

#### Scenario: Catalog unavailable

- **WHEN** the catalog cannot be asked
- **THEN** no guest is reported as without entity, and a warning explains why

### Requirement: Entities that point at nothing are reported

The report SHALL have a `missing-target` finding for every catalog entity with `proxmox.com/` annotations that name an instance that is not configured, a node or guest id that does not exist on its instance, or a tag or pool that selects no guest, and for annotations that cannot be understood. The finding SHALL say what is missing. Entities of an instance that could not be read SHALL NOT be reported.

#### Scenario: Deleted guest

- **WHEN** a component names the guest id 150 and the instance has no such guest
- **THEN** the component is reported, and the finding names the id 150

#### Scenario: Some ids of a list

- **WHEN** an entity lists the ids 101 and 150 and only 101 exists
- **THEN** the entity is reported for 150

#### Scenario: Unknown instance

- **WHEN** an entity names an instance that no connection has
- **THEN** the entity is reported, and the finding names the instance

#### Scenario: Instance down

- **WHEN** the instance an entity names cannot be read
- **THEN** the entity is not reported

### Requirement: Stopped guests that hold disk are reported

The report SHALL have a `stopped-with-disk` finding for every guest that is not a template, is stopped and has disk space allocated, with the allocated size.

#### Scenario: Stopped guest with a disk

- **WHEN** a stopped virtual machine has a 32 GiB disk
- **THEN** it is reported with that size

#### Scenario: Running guest

- **WHEN** a guest is running
- **THEN** it is not reported as stopped with disk

### Requirement: Oversized guests are reported

The report SHALL have an `oversized` finding for every running guest with an uptime of at least a week whose usage, averaged over the week Proxmox recorded, is below 10 % of its CPUs when it has at least two, or below 30 % of its memory when it has at least 2 GiB. The finding SHALL carry the averages and what is assigned. A guest whose history cannot be read SHALL be skipped and counted in a warning.

#### Scenario: Idle guest with many cores

- **WHEN** a guest with 8 CPUs ran all week at an average of 3 % CPU
- **THEN** it is reported as oversized for CPU

#### Scenario: Recently started guest

- **WHEN** a guest has been running for a day
- **THEN** it is not checked

#### Scenario: Single core

- **WHEN** a guest with one CPU ran all week at 2 % CPU and 80 % memory
- **THEN** it is not reported

### Requirement: Guests without a backup job are reported

The report SHALL have a `no-backup-job` finding for every guest that is not a template and that Proxmox reports as not covered by a backup job. When Proxmox cannot be asked about the coverage, no guest of that instance SHALL be reported.

#### Scenario: Uncovered guest

- **WHEN** Proxmox lists guest 102 as not backed up
- **THEN** 102 is reported

#### Scenario: Coverage unknown

- **WHEN** the token may not read the backup coverage
- **THEN** no guest of the instance is reported as without backup job

### Requirement: The report follows the inventory permission

The report SHALL require the `proxmox.inventory.read` permission. Under a conditional decision it SHALL be made only from the instances, nodes and guests the decision covers, SHALL report an entity that points at nothing only for an instance the decision covers, and SHALL be marked as limited.

#### Scenario: Denied

- **WHEN** a user without the permission asks for the report
- **THEN** the answer is 403

#### Scenario: One pool

- **WHEN** a user whose permission covers one pool asks for the report
- **THEN** every guest finding is about a guest of that pool, and the report is marked as limited

### Requirement: Reports tab

The Proxmox page SHALL have a "Reports" tab that shows the findings grouped by kind, each group with a title, a sentence that says what it means, and a table of its findings; a guest SHALL link to its page on the Proxmox page and an entity to its page in the catalog. A kind without findings SHALL say that there is nothing to report. The tab SHALL show the warnings of the report, when the report was made, and a way to make it again.

#### Scenario: Findings

- **WHEN** the report has two guests without entity and one oversized guest
- **THEN** the tab shows both groups with their counts and rows, and says for the other kinds that nothing was found

#### Scenario: Not allowed

- **WHEN** the backend refuses the report
- **THEN** the tab says that the permission is missing

#### Scenario: Last backup

- **WHEN** the report has a guest whose last backup is twelve days old and one that was never backed up
- **THEN** the "No recent backup" group shows when the first was backed up last, and "never" for the second

### Requirement: Guests without a recent backup are reported

The report SHALL have a `stale-backup` finding for every guest that is not a template and whose newest good backup archive, in any backup storage of its instance, is more than eight days old, with the time of that backup, and for every such guest that has no good backup at all. A backup whose verification failed SHALL NOT count as good. When a backup storage of an instance cannot be read, no guest of that instance SHALL be reported, and the report SHALL say so in a warning.

#### Scenario: Old backup

- **WHEN** the newest backup of guest 101 was made twelve days ago
- **THEN** 101 is reported with the time of that backup

#### Scenario: Recent backup

- **WHEN** guest 102 has a backup from yesterday and one from last month
- **THEN** 102 is not reported

#### Scenario: No backup

- **WHEN** no storage has a backup of guest 103
- **THEN** 103 is reported as never backed up

#### Scenario: Failed verification

- **WHEN** the backup of yesterday failed its verification and the one before it is ten days old
- **THEN** the guest is reported with the time of the older backup

#### Scenario: Proxmox Backup Server

- **WHEN** the recent backup of a guest is in a Proxmox Backup Server that is attached as a storage
- **THEN** the guest is not reported

#### Scenario: Shared storage

- **WHEN** a shared backup storage is available on three nodes
- **THEN** its content is read once

#### Scenario: Unreadable storage

- **WHEN** one backup storage of an instance cannot be read
- **THEN** no guest of that instance is reported as without recent backup, and a warning names the storage
