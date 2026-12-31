# Spec Delta

## ADDED Requirements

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
