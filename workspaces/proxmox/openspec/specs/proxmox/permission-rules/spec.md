# permission-rules Specification

## Purpose

Defines the resource type and the rules of the Proxmox permissions, and what a conditional permission decision means for the inventory, for single resources and for power changes.

## Requirements

### Requirement: Proxmox resources are a permission resource type

The system SHALL register the resource type `proxmox-resource` with the permission framework, together with the Proxmox permissions and rules. A resource SHALL have a kind (instance, node, storage or guest), the host and port of its instance and, for a guest, its resource pool and tags. The system SHALL resolve references of the forms `instance:<host>`, `node:<host>/<node>` and `guest:<host>/<vmid>` for the permission framework.

#### Scenario: Framework asks about a guest

- **WHEN** the permission framework asks the backend to apply the condition "has the tag team-a" to `guest:pve.example.com:8006/101`, and that guest has the tag
- **THEN** the backend reads the guest from Proxmox and answers with an allow

#### Scenario: Reference that leads nowhere

- **WHEN** the permission framework asks about a reference that names no configured instance, no existing guest, or is malformed
- **THEN** the answer is a deny

#### Scenario: Rules are listed

- **WHEN** the permission metadata of the backend is requested
- **THEN** it lists both permissions with the resource type `proxmox-resource`, and the rules with their parameters

### Requirement: Rules select resources by instance, pool, tag and kind

The system SHALL provide the rules `IS_INSTANCE` (the resource belongs to one of the given instances, compared by host and port without regard to case), `IS_IN_POOL` (it is in one of the given resource pools), `HAS_TAG` (it has at least one of the given tags, without regard to case) and `IS_KIND` (it is of one of the given kinds). Each rule SHALL require a non-empty list.

#### Scenario: Instance

- **WHEN** `IS_INSTANCE` is given `pve.example.com:8006`
- **THEN** the instance, its nodes, storages and guests match, and nothing of another instance does

#### Scenario: Pool

- **WHEN** `IS_IN_POOL` is given `team-a`
- **THEN** the guests of that pool match, and guests of other pools or of none, nodes and instances do not

#### Scenario: Tag

- **WHEN** `HAS_TAG` is given `web` and `db`
- **THEN** a guest tagged `Web` matches, and a guest tagged only `cache` does not

#### Scenario: Kind

- **WHEN** `IS_KIND` is given `instance` and `node`
- **THEN** instances and nodes match, and guests and storages do not

### Requirement: A conditional decision filters the inventory

When the decision for `proxmox.inventory.read` is conditional, the inventory SHALL contain only the instances, nodes, storages and guests whose resource matches the conditions, and SHALL be marked as limited. An instance that matches SHALL be listed with its figures for the whole instance, and one that could not be read SHALL be listed with its error when it matches.

#### Scenario: Only one pool

- **WHEN** a user whose decision is "in the pool team-a" requests the inventory
- **THEN** it lists the guests of that pool and no instances, nodes, storages or other guests, and says that it is limited

#### Scenario: Pool and infrastructure

- **WHEN** the decision is "in the pool team-a, or of the kind instance or node"
- **THEN** all instances and nodes are listed, the guests of the pool, and no storages

#### Scenario: One instance

- **WHEN** the decision is "of the instance pve.example.com:8006" and two instances are configured
- **THEN** everything of that instance is listed and nothing of the other

### Requirement: A conditional decision guards single resources

When the decision for `proxmox.inventory.read` is conditional, every inventory endpoint that addresses an instance, a node or a guest SHALL be served only when that resource matches the conditions, and SHALL otherwise be rejected as not allowed without reading anything else. A guest that does not exist SHALL be rejected the same way. This applies to details, usage, usage history, guest information, protection, tasks and health.

#### Scenario: Matching guest

- **WHEN** a user whose decision is "in the pool team-a" requests the details, the usage history or the tasks of a guest of that pool by address
- **THEN** they are returned

#### Scenario: Other guest

- **WHEN** that user requests anything about a guest outside the pool, or with an id that does not exist
- **THEN** the request is rejected as not allowed

#### Scenario: Node and instance

- **WHEN** that user requests the details of a node, or the details or the health of the instance
- **THEN** the request is rejected as not allowed, and nothing is read from Proxmox

### Requirement: A conditional decision guards power changes

When the decision for `proxmox.guest.power` is conditional, a power request SHALL be served only when the guest it addresses matches the conditions, whether it is addressed by entity, as a member of a guest group or by instance and id. A request by instance and id SHALL in addition need the guest to match the decision for `proxmox.inventory.read`.

#### Scenario: Own guest by entity

- **WHEN** a user whose power decision is "has the tag team-a" posts an action for an entity whose guest has that tag
- **THEN** the action is sent to Proxmox

#### Scenario: Other guest by entity

- **WHEN** that user posts an action for an entity, or for a member of a guest group, whose guest does not have the tag
- **THEN** the request fails with a not-allowed error, nothing is sent to Proxmox, and the audit event records the failure

#### Scenario: By address

- **WHEN** a user may view everything, and their power decision is "in the pool team-a"
- **THEN** a request by instance and id succeeds for a guest of the pool and is rejected as not allowed for any other

### Requirement: Policy authors get the conditions

The node library SHALL export the resource reference of the resource type, the rules, a condition factory for each rule, and a function that builds a conditional decision for a Proxmox permission, so that a permission policy can be written without the backend plugin as a dependency. The common package SHALL export the name of the resource type and functions that build and parse resource references.

#### Scenario: Conditional policy

- **WHEN** a policy answers a request for a permission of the resource type `proxmox-resource` with a decision built from the exported conditions
- **THEN** the backend enforces it as described here

#### Scenario: Plain policy

- **WHEN** a policy answers with a plain allow or deny, or no policy is installed
- **THEN** everything behaves as it did before there were rules

### Requirement: The permissions of the writing actions belong to the resource type

The permissions `proxmox.guest.create`, `proxmox.guest.update`, `proxmox.guest.delete`, `proxmox.guest.migrate` and `proxmox.pool.manage` SHALL be permissions of the `proxmox-resource` type, registered with the same rules as `proxmox.inventory.read` and `proxmox.guest.power`, so that a policy can answer each with conditions.

#### Scenario: Registered

- **WHEN** the backend starts
- **THEN** the resource type lists the seven Proxmox permissions

#### Scenario: Conditions for a new permission

- **WHEN** a policy answers `proxmox.guest.delete` with the condition "has the tag `dev`"
- **THEN** the decision is applied to the guest an action is about

### Requirement: A resource pool is a resource of its own kind

A resource pool SHALL be a resource of the kind `pool`, with its instance and its id as pool. `IS_IN_POOL` SHALL match the pool it names, `IS_INSTANCE` the pools of the instance, and `IS_KIND` SHALL accept `pool`.

#### Scenario: The pool of a team

- **WHEN** the decision is `IS_IN_POOL` for `team-a`
- **THEN** the pool `team-a` matches and the pool `team-b` does not

#### Scenario: Kind

- **WHEN** `IS_KIND` is given `pool`
- **THEN** pools match, and guests do not

### Requirement: A conditional decision filters pools and container templates

When the decision for `proxmox.inventory.read` is conditional, `GET /inventory/pools` SHALL list only the pools whose resource matches, and `GET /inventory/os-templates` only the templates whose storage matches as a resource of the kind `storage`. Both SHALL be marked as limited.

#### Scenario: Only one pool

- **WHEN** a user whose decision is "in the pool team-a" requests the pools
- **THEN** the list has `team-a` only and says that it is limited

#### Scenario: Templates of an instance

- **WHEN** the decision is "of the instance Homelab" and the templates are requested
- **THEN** the templates on the storages of Homelab are listed, and none of Office
