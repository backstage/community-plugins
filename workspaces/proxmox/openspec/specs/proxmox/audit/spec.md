# proxmox/audit Specification

## Purpose

Which operations of the Proxmox backend write audit events, with which event id, severity and fields, how refusals are recorded, and when reads are recorded.

## Requirements

### Requirement: Every change of Proxmox through an action is audited

Every action that is not read-only SHALL record one audit event per invocation with the auditor of the backend, created before the caller's permission is checked and marked as succeeded or failed when the action ends. The event SHALL say which action ran, who invoked it, and what it was about.

#### Scenario: A guest is deleted

- **WHEN** a user runs `proxmox:delete-vm` for guest 105 and Proxmox removes it
- **THEN** a `guest-delete` event with the action id, the user, the connection, the node and the guest id is recorded as succeeded, with the task id

#### Scenario: Proxmox refuses

- **WHEN** an action fails because Proxmox answers with an error
- **THEN** its event is recorded as failed with that error

#### Scenario: Every writing action

- **WHEN** the registered actions are listed
- **THEN** every action that is not read-only has an audit event id and a severity

### Requirement: Severity follows what can be lost

Audit events SHALL have the severity `high` for deleting a guest, deleting a pool and emptying a node; `medium` for creating, cloning, changing, power and migrating; and `low` for reads.

#### Scenario: Emptying a node

- **WHEN** `proxmox:drain-node` is invoked
- **THEN** its `node-drain` event has the severity `high`

#### Scenario: Creating a guest

- **WHEN** `proxmox:create-vm` or `proxmox:clone-vm` is invoked
- **THEN** its `guest-create` event has the severity `medium`

#### Scenario: Power through an action

- **WHEN** `proxmox:set-vm-power-state` is invoked
- **THEN** it records a `guest-power` event of severity `medium`, like the power routes

### Requirement: A refusal leaves a trace

Every route and action SHALL record a failed audit event when the caller is refused because a permission is denied or does not cover the resource, for reads as well as for changes, whether or not reads are audited. The event SHALL name the permission and what was asked for.

#### Scenario: Refused change

- **WHEN** a user without `proxmox.guest.delete` runs `proxmox:delete-vm`
- **THEN** a `guest-delete` event of severity `high` is recorded as failed with the not-allowed error, and Proxmox is not asked

#### Scenario: Refused read

- **WHEN** a user without `proxmox.task.read` asks for the tasks of a guest
- **THEN** an `access-denied` event of severity `low` with the permission, the route and the guest is recorded as failed

#### Scenario: Not covered

- **WHEN** a user whose permission covers one pool asks for a guest outside it
- **THEN** a failed event is recorded as for a denied permission

#### Scenario: Power route

- **WHEN** a power request through the HTTP API is refused
- **THEN** its `guest-power` event is recorded as failed, and no second event is written

### Requirement: Sensitive reads can be audited

When `proxmox.audit.reads` is `true`, the system SHALL record an audit event of severity `low` for reading the details of a guest with its configuration, for reading what a guest reports about itself, and for reading the inventory, through routes and through actions. It SHALL be off by default.

#### Scenario: Off by default

- **WHEN** the configuration does not set `proxmox.audit.reads` and a user opens the page of a guest
- **THEN** no audit event is recorded for the reads

#### Scenario: Guest details

- **WHEN** read auditing is on and a user reads the details of guest 101
- **THEN** a `guest-fetch` event with the instance and the guest id is recorded as succeeded

#### Scenario: Inventory

- **WHEN** read auditing is on and a user reads the inventory, or an agent runs `proxmox:list-guests`
- **THEN** an `inventory-fetch` event is recorded

#### Scenario: Other reads

- **WHEN** read auditing is on and a user reads the usage history of a guest
- **THEN** no audit event is recorded for it

### Requirement: Repeated reads are recorded once per interval

The same read by the same caller SHALL be recorded at most once within `proxmox.audit.readsRepeatSeconds`, 300 by default; with `0` every read SHALL be recorded. Refusals SHALL always be recorded.

#### Scenario: A view that polls

- **WHEN** read auditing is on and the tab of a guest reads its details every 5 seconds for a minute
- **THEN** one `guest-fetch` event is recorded

#### Scenario: Another user

- **WHEN** a second user reads the same guest within the interval
- **THEN** an event is recorded for that user too

#### Scenario: After the interval

- **WHEN** the same user reads the guest again after the interval has passed
- **THEN** another event is recorded

### Requirement: Audit events hold no secrets

Audit events SHALL carry what identifies the caller and the target, and SHALL NOT carry the input of an action as a whole, configuration values of a guest, or anything read from Proxmox.

#### Scenario: Config update with cloud-init

- **WHEN** `proxmox:update-vm-config` is invoked with a cloud-init password and SSH keys
- **THEN** its event names the guest and the action, and contains neither the password nor the keys
