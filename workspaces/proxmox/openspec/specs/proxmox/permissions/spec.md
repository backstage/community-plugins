# proxmox/permissions Specification

## Purpose

Which permissions the Proxmox plugins have, which of them every route and action asks of the caller, how several are decided together, and how the views leave out what the user may not read.

## Requirements

### Requirement: Every read has a permission of its own

The system SHALL define a resource permission of the type `proxmox-resource` for each kind of information it reads, next to those for the inventory, for power and for the writing actions: for the Proxmox resource of a catalog entity, the usage history, what a guest reports about itself, snapshots and backups, the health of an instance, the task history, the report, the capacity and what is pending on the nodes. All SHALL be listed for permission policies.

#### Scenario: Listed for policies

- **WHEN** the permission metadata of the backend plugin is read
- **THEN** it lists all sixteen permissions, each of the type `proxmox-resource`

#### Scenario: The names

- **WHEN** the permissions are listed
- **THEN** the new ones are `proxmox.entity.read`, `proxmox.usage.read`, `proxmox.guest.info.read`, `proxmox.guest.protection.read`, `proxmox.health.read`, `proxmox.task.read`, `proxmox.report.read`, `proxmox.capacity.read` and `proxmox.maintenance.read`

#### Scenario: No policy

- **WHEN** the Backstage instance has no permission policy
- **THEN** every signed-in user has all of them, and the routes answer as before

### Requirement: A route asks for how the resource is reached and for what is read

Every route that reads from Proxmox SHALL require `proxmox.entity.read` when it is below `/entities` and `proxmox.inventory.read` otherwise, and on top the permission of what it reads. It SHALL ask for all of them in one question to the permission backend, and SHALL answer a denied one with a not-allowed error that names it, before anything is asked of Proxmox. A power request through an entity SHALL require `proxmox.entity.read` next to the power permission.

#### Scenario: Tasks through an entity

- **WHEN** a user with `proxmox.entity.read` and without `proxmox.task.read` asks for the tasks of an entity
- **THEN** the request fails with a not-allowed error that names `proxmox.task.read`, and Proxmox is not asked

#### Scenario: Details without the rest

- **WHEN** the same user asks for the details of that entity
- **THEN** the details are returned

#### Scenario: Report without its permission

- **WHEN** a user with `proxmox.inventory.read` and without `proxmox.report.read` asks for the report
- **THEN** the request fails with a not-allowed error that names `proxmox.report.read`

#### Scenario: Power through an entity

- **WHEN** a user with the power permission and without `proxmox.entity.read` posts a power action for an entity
- **THEN** the request fails with a not-allowed error and nothing is sent to Proxmox

### Requirement: Conditional decisions are applied each by itself

When the policy answers one or more of the permissions of a route with conditions, the resource the route is about SHALL match every such decision, and a list SHALL contain what all of them cover. For an entity that refers to a group of guests, the group as a whole SHALL be served only when every member matches, while a member that matches SHALL be served by itself. A guest that does not exist SHALL be refused like one that is not covered when it is addressed by instance and id.

#### Scenario: Entity of a covered guest

- **WHEN** `proxmox.entity.read` is limited to the pool `pool-prod` and a user asks for the details of an entity whose guest is in that pool
- **THEN** the details are returned

#### Scenario: Group with a member outside

- **WHEN** the same user asks for the details of an entity whose group has a member outside the pool
- **THEN** the request fails with a not-allowed error that names `proxmox.entity.read`

#### Scenario: Member inside

- **WHEN** the same user asks for the details of a member of that group that is in the pool
- **THEN** the details of that member are returned

#### Scenario: Two decisions

- **WHEN** `proxmox.entity.read` covers both guests of an entity and `proxmox.usage.read` covers one of them
- **THEN** the usage history of that one is returned, and that of the other is refused with an error that names `proxmox.usage.read`

### Requirement: The caller can ask what they may do

The backend SHALL serve `GET /access` to signed-in users, answering for every permission of the Proxmox plugins with `allowed`, `limited` when the decision depends on the resource, or `denied`. It SHALL read nothing from Proxmox.

#### Scenario: Mixed answer

- **WHEN** a user whose inventory permission is conditional and whose report permission is denied asks
- **THEN** the answer says `limited` for `proxmox.inventory.read`, `denied` for `proxmox.report.read` and `allowed` for the others

#### Scenario: Unauthenticated

- **WHEN** the route is called without credentials
- **THEN** the request is rejected as unauthenticated

### Requirement: The views do not ask for what the user may not read

The frontend plugin SHALL read what the user may do once per page and SHALL NOT send a read that needs a permission the answer says is denied. It SHALL leave out what shows denied data, and SHALL name the missing permission, without a retry, when a whole view is denied. A permission that is `limited` SHALL be treated as given. When what the user may do cannot be read, nothing SHALL be left out.

#### Scenario: Cards left out

- **WHEN** a user without `proxmox.task.read` and `proxmox.guest.info.read` opens the Proxmox tab of a guest
- **THEN** the details are shown, there is no "Tasks" and no "Guest system" card, and the backend is asked for neither

#### Scenario: Tabs left out

- **WHEN** a user without `proxmox.report.read` opens the Proxmox page
- **THEN** there is no "Reports" tab and no "Report findings" card, and the report is not read

#### Scenario: Graphs without the history

- **WHEN** a user without `proxmox.usage.read` opens the Proxmox tab of a guest
- **THEN** the graphs show the live readings from then on, no timeframe is offered, and the history is not read

#### Scenario: Whole view denied

- **WHEN** a user without `proxmox.entity.read` opens the Proxmox tab of an entity
- **THEN** a note names the permission, there is no retry, and the details are not read

#### Scenario: Older backend

- **WHEN** the backend does not say what the user may do
- **THEN** the views read everything as before
