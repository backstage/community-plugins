# proxmox/notifications Specification

## Purpose

Telling the owners of Proxmox guests, through Backstage notifications, about what happens to their guests: a missing backup, a move off a node.

## Requirements

### Requirement: Notifications are off unless configured

The backend SHALL send no notification and schedule no task unless `proxmox.notifications` asks for it: `staleBackups.schedule` for notifications about missing backups, `drains: true` for notifications about a drain.

#### Scenario: Nothing configured

- **WHEN** the backend starts without `proxmox.notifications`
- **THEN** no task is scheduled, and a drain sends no notification

### Requirement: Owners are told about guests without a recent backup

On the configured schedule the backend SHALL read the report with its own credentials and SHALL send every owner of a guest with a "no recent backup" finding one notification that says how many of their guests are affected and names them. A guest with several owners SHALL be named to each. Repeated runs SHALL use the same scope per owner, so that a notification is renewed and not added.

#### Scenario: Two teams

- **WHEN** two guests of `group:default/team-a` and one of `group:default/ops` have no recent backup
- **THEN** `team-a` receives one notification naming two guests, and `ops` one naming one

#### Scenario: All backed up

- **WHEN** no guest has such a finding
- **THEN** no notification is sent

#### Scenario: Notifications cannot be sent

- **WHEN** the notifications service refuses a notification
- **THEN** the run logs a warning and goes on with the other owners

### Requirement: Owners are told when a drain moves their guests

With `drains: true`, `proxmox:drain-node` SHALL, before it moves the first guest, send every owner of a guest that is about to move one notification that names the node and their guests. A failure to notify SHALL NOT stop the drain.

#### Scenario: Drain of a node

- **WHEN** a node with a guest of `group:default/team-a` is drained
- **THEN** `team-a` receives a notification naming the node and the guest before the guest is migrated

#### Scenario: Nothing to move

- **WHEN** the node has no guest to move
- **THEN** no notification is sent

#### Scenario: Notifying fails

- **WHEN** the owners cannot be determined or the notification cannot be sent
- **THEN** the guests are moved all the same

### Requirement: Guests nobody owns go to a fallback owner

When `proxmox.notifications.fallbackOwner` names an entity, notifications about guests without an owner SHALL be sent to it. Without it nobody SHALL be told about those guests, and the run SHALL report how many there were.

#### Scenario: Fallback configured

- **WHEN** a guest without an owner has no recent backup and the fallback owner is `group:default/platform`
- **THEN** `platform` receives a notification naming that guest

#### Scenario: No fallback

- **WHEN** a guest without an owner has no recent backup and no fallback owner is configured
- **THEN** no notification is sent for it
