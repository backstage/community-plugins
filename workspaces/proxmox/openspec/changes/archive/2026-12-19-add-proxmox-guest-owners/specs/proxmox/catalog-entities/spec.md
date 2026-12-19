# Spec Delta

## MODIFIED Requirements

### Requirement: Entity owner is configurable

The system SHALL set `spec.owner` of every emitted entity to the value of `catalog.providers.proxmox.owner`, and to `unknown` when that option is absent, unless an owner is derived from Proxmox for a virtual machine or container.

#### Scenario: Owner is configured

- **WHEN** `catalog.providers.proxmox.owner` is `group:default/infrastructure`
- **THEN** every Proxmox entity has that owner

#### Scenario: Owner is not configured

- **WHEN** no owner is configured
- **THEN** every Proxmox entity has the owner `unknown`

#### Scenario: Nodes and instances

- **WHEN** owners are derived from Proxmox for guests
- **THEN** node and instance entities still have the configured owner

## ADDED Requirements

### Requirement: The owner of a guest can come from a tag

When `catalog.providers.proxmox.ownership.tagPrefix` is set, the system SHALL take the owner of a virtual machine or container from the tag that starts with that prefix: the rest of the tag is the name of a group in the default namespace. The comparison SHALL ignore case. With several such tags the first in alphabetical order SHALL be used. A tag that is only the prefix SHALL be ignored.

#### Scenario: Owner tag

- **WHEN** the prefix is `owner-` and a guest has the tags `web` and `owner-team-a`
- **THEN** its entity has the owner `group:default/team-a`

#### Scenario: No owner tag

- **WHEN** a guest has no tag with the prefix
- **THEN** the tag does not decide its owner

### Requirement: The owner of a guest can come from its description

When `catalog.providers.proxmox.ownership.description` is `true`, the system SHALL read the description of every ingested guest whose owner no tag decides, and SHALL take the owner from the first "owned by <reference>" or "owner: <reference>" in it, ignoring case. A reference without kind or namespace SHALL be a group in the default namespace. A description that cannot be read SHALL NOT fail the refresh.

#### Scenario: Written by the self-service template

- **WHEN** the description of a guest is "Component checkout, owned by group:default/team-a. Requested through Backstage by user:default/jane."
- **THEN** its entity has the owner `group:default/team-a`

#### Scenario: Short form

- **WHEN** the description has the line "Owner: team-b"
- **THEN** its entity has the owner `group:default/team-b`

#### Scenario: Neither group nor user

- **WHEN** the description says "owned by component:default/shop"
- **THEN** the description does not decide the owner

#### Scenario: Not enabled

- **WHEN** `description` is not set
- **THEN** no description is read

#### Scenario: Description unreadable

- **WHEN** the configuration of one guest cannot be read
- **THEN** the other guests are ingested with their owners, and that guest with the owner of its pool or the configured owner

### Requirement: The owner of a guest can come from its pool

When `catalog.providers.proxmox.ownership.pools` maps the resource pool of a guest to an owner, and neither a tag nor the description decides, the system SHALL use that owner. A value that is not an entity reference SHALL be rejected at startup with an error that names the configuration key.

#### Scenario: Mapped pool

- **WHEN** `pools` maps `pool-dev` to `group:default/dev-team` and a guest is in `pool-dev`
- **THEN** its entity has the owner `group:default/dev-team`

#### Scenario: Tag wins

- **WHEN** the guest in `pool-dev` also has the tag `owner-team-a`
- **THEN** its entity has the owner `group:default/team-a`

#### Scenario: Unmapped pool

- **WHEN** a guest is in a pool the mapping does not have
- **THEN** its entity has the configured owner
