# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
