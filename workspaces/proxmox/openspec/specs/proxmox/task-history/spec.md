# task-history Specification

## Purpose

Defines how the Proxmox plugins obtain and show the recent Proxmox tasks of a virtual machine, container or node: what was done to it, by whom, when, and whether it worked.

## Requirements

### Requirement: Tasks are read next to the details

The system SHALL expose read-only endpoints that return the recent tasks of the guest or node a catalog entity refers to, of a guest of an entity's guest group, and of a guest or node addressed by instance and id or name. Each SHALL have the access rules of the details endpoint for the same address: catalog access for an entity, membership for a group member, the `proxmox.inventory.read` permission for an address. They SHALL only issue read requests to Proxmox.

#### Scenario: Entity that refers to a guest

- **WHEN** a signed-in user requests the tasks of an entity annotated with `proxmox.com/vmid: "101"`
- **THEN** the response lists tasks of guest 101

#### Scenario: Entity that refers to a node

- **WHEN** the tasks of an entity annotated with `proxmox.com/node: pve1` are requested
- **THEN** the response lists tasks of the node `pve1`

#### Scenario: Entity with neither

- **WHEN** tasks are requested for an entity that refers to an instance or to a group as a whole
- **THEN** the request fails with an input error

#### Scenario: Guest outside the group

- **WHEN** the tasks of guest 300 are requested through an entity whose group consists of 101 and 102
- **THEN** the request fails with a not-found error

#### Scenario: By address without the permission

- **WHEN** a user without `proxmox.inventory.read` requests tasks by instance and id
- **THEN** the request fails with a not-allowed error and nothing is asked of Proxmox

### Requirement: The most recent tasks with their outcome

The response SHALL list the most recent tasks, newest first and limited to 25: for a guest the tasks about that guest on the node it is on, for a node all tasks of the node. Each task SHALL carry its Proxmox id, its type, what it was about, the user, the node, when it started and, once it has ended, when it ended. Each SHALL state its outcome: running, succeeded, ended with warnings, or failed, with the reason Proxmox gives for warnings and failures.

#### Scenario: Failed start

- **WHEN** Proxmox reports a `qmstart` task of guest 101 that ended with `start failed: QEMU exited with code 1`
- **THEN** the task is listed as failed with that reason

#### Scenario: Successful task

- **WHEN** Proxmox reports a task that ended with `OK`
- **THEN** it is listed as succeeded, without a reason

#### Scenario: Running task

- **WHEN** Proxmox reports a task without an end
- **THEN** it is listed as running

#### Scenario: Task with warnings

- **WHEN** Proxmox reports a task that ended with `WARNINGS: 2`
- **THEN** it is listed as ended with warnings, with that text

#### Scenario: Nothing was ever done

- **WHEN** Proxmox reports no task
- **THEN** the response has an empty list

### Requirement: Failures can be asked for alone

When the request asks for failures only, the response SHALL list the most recent tasks that did not succeed, so that failures are found even when many successful tasks came after them.

#### Scenario: Failures behind many tasks

- **WHEN** a node ran a hundred successful tasks since its last failed one, and failures only are requested
- **THEN** the failed task is in the response

#### Scenario: Unknown value

- **WHEN** the request carries something other than `true` or `false` for failures only
- **THEN** it fails with an input error

### Requirement: The views show recent tasks

The "Proxmox" tab of a guest or node, the view of an opened member of a guest group and the guest and node pages of the Proxmox page SHALL show a "Tasks" card that lists the tasks with a readable name, their subject, user, start, duration and outcome, with failed tasks set apart and their reason shown. The card SHALL offer to show failed tasks only, SHALL be loaded separately from the details, and its failure SHALL NOT affect the rest of the view.

#### Scenario: Guest with a failed start

- **WHEN** the tab of a guest whose last start failed is shown
- **THEN** the "Tasks" card lists the start as failed with the reason, above the older tasks

#### Scenario: Failed only

- **WHEN** the user chooses to see failed tasks only
- **THEN** the card asks for failures only and lists what comes back

#### Scenario: No tasks

- **WHEN** there are no tasks, or no failed ones when only those are shown
- **THEN** the card says so

#### Scenario: Tasks cannot be read

- **WHEN** the request for the tasks fails
- **THEN** the card says so and the rest of the view is shown as before
