# catalog-entities Specification

## Purpose

Defines how the inventory of the configured Proxmox VE instances — the instances themselves, their nodes, virtual machines and containers — is ingested into the Backstage Software Catalog as entities, and how adopters control which of these types are ingested.

## Requirements

### Requirement: Ingestion is enabled per entity type

The system SHALL read four options under `catalog.providers.proxmox`: `instances`, `nodes`, `vms` and `containers`. An entity type SHALL be ingested completely when its option is `true` and not at all when it is `false` or absent. `vms` and `containers` SHALL additionally accept a list of tags, as defined by the tag selection requirement.

#### Scenario: Only virtual machines are enabled

- **WHEN** configuration sets `catalog.providers.proxmox.vms: true` and leaves the other three options out
- **THEN** the catalog receives one entity per virtual machine
- **AND** it receives no instance, node or container entities

#### Scenario: Nothing is enabled

- **WHEN** the catalog module is installed and `catalog.providers.proxmox` is absent, or all four options are absent or `false`
- **THEN** no Proxmox entity is added to the catalog and no request is sent to any Proxmox instance
- **AND** the backend starts normally and logs that Proxmox catalog ingestion is disabled

#### Scenario: A type is switched off again

- **WHEN** `containers` was `true`, container entities exist in the catalog, and the backend is restarted with `containers: false`
- **THEN** the container entities are removed from the catalog with the next refresh
- **AND** entities of the types that are still enabled remain

#### Scenario: Invalid option value

- **WHEN** one of the four options is set to a value that is neither a boolean nor, for `vms` and `containers`, a list of tags
- **THEN** backend startup fails with an error naming the offending configuration key

### Requirement: Virtual machines and containers can be selected by tag

When `vms` or `containers` is a list of tags, the system SHALL ingest only the guests of that type that carry at least one of the listed tags in Proxmox. Tags SHALL be compared in the form they have on the emitted entities, ignoring case. An empty list SHALL be treated as `false`. `instances` and `nodes` SHALL NOT accept a list.

#### Scenario: One tag overlaps

- **WHEN** `vms` is `[prod, staging]` and an instance has a virtual machine tagged `db;prod`, one tagged `web;dev` and one without tags
- **THEN** only the virtual machine tagged `db;prod` is ingested

#### Scenario: Types are selected independently

- **WHEN** `vms` is `[prod]` and `containers` is `true`
- **THEN** all containers are ingested regardless of their tags
- **AND** only virtual machines tagged `prod` are ingested

#### Scenario: Case differs

- **WHEN** `vms` is `[Prod]` and a virtual machine is tagged `prod` in Proxmox
- **THEN** that virtual machine is ingested

#### Scenario: Selecting templates

- **WHEN** `vms` is `[template]`
- **THEN** the virtual machine templates are ingested

#### Scenario: A tag is removed from a guest

- **WHEN** a virtual machine was ingested because of its tag and that tag is removed in Proxmox
- **THEN** its entity is removed from the catalog with the next refresh

#### Scenario: Parents are not filtered

- **WHEN** `nodes` is `true` and `vms` is `[prod]`
- **THEN** every node is ingested, including nodes without a selected virtual machine

#### Scenario: Invalid list

- **WHEN** `vms` is a list containing an entry that is not a non-empty string, or `nodes` or `instances` is a list
- **THEN** backend startup fails with an error naming the offending configuration key

### Requirement: Every connection offered to the catalog is ingested

The system SHALL ingest from every Proxmox connection that the `proxmox/connections` capability resolves for the `catalog` plugin: connections and auth entries without `match.plugins`, and those whose `match.plugins` includes `catalog`. It SHALL accept both the `token` and the `password` auth method and prefer `token` when a connection configures both.

#### Scenario: Two connections are configured

- **WHEN** two Proxmox connections without `match` are configured and `vms` is enabled
- **THEN** the catalog contains the virtual machines of both instances

#### Scenario: Connection scoped to the actions only

- **WHEN** a connection sets `match.plugins: [proxmox]`
- **THEN** nothing is ingested from that connection
- **AND** the Proxmox actions can still use it

#### Scenario: Separate credentials for ingestion

- **WHEN** one connection configures a token auth entry with `match.plugins: [catalog]` and another token auth entry with `match.plugins: [proxmox]`
- **THEN** ingestion authenticates with the first token and the actions with the second

#### Scenario: No connection is available

- **WHEN** at least one type is enabled and no Proxmox connection is offered to the catalog
- **THEN** the backend starts normally, no entity is added, and a message stating that no Proxmox connection is available for catalog ingestion is logged

### Requirement: Ingested objects are represented as Resource entities

The system SHALL emit each ingested object as an entity of kind `Resource` in the `default` namespace, with `spec.type` `proxmox-instance` for an instance, `proxmox-node` for a node, `proxmox-vm` for a virtual machine and `proxmox-container` for a container. Each entity SHALL carry a human readable `metadata.title` and a link to the object in the Proxmox web interface.

#### Scenario: A virtual machine is ingested

- **WHEN** an instance reports a virtual machine with id `100` and name `web-01` on node `pve1`
- **THEN** the catalog contains a `Resource` with `spec.type: proxmox-vm` and `metadata.title: web-01`

#### Scenario: An instance is ingested

- **WHEN** `instances` is enabled for a connection titled `Homelab`
- **THEN** the catalog contains one `Resource` with `spec.type: proxmox-instance` and `metadata.title: Homelab`

#### Scenario: Templates

- **WHEN** an instance reports a virtual machine or container that is a Proxmox template
- **THEN** it is ingested like any other virtual machine or container and its entity carries the tag `template`

### Requirement: Entity names are stable and unique

The system SHALL derive `metadata.name` from the host of the connection and, for nodes, the node name, and for virtual machines and containers, the numeric guest id. Names SHALL be valid catalog entity names. The name of a virtual machine or container SHALL NOT depend on the node it runs on or on its display name.

#### Scenario: Same guest id on two instances

- **WHEN** two connections each report a virtual machine with id `100`
- **THEN** the catalog contains two distinct entities

#### Scenario: A guest is renamed or migrated

- **WHEN** a virtual machine is renamed in Proxmox or migrated to another node of the same cluster
- **THEN** after the next refresh the same entity reflects the new title or node, and no second entity appears

#### Scenario: Host that makes the name too long

- **WHEN** the derived name would exceed the length the catalog allows for an entity name
- **THEN** a shortened name that is still valid, unique and identical on every refresh is used

### Requirement: Entities identify their Proxmox origin

The system SHALL annotate every emitted entity with the host of the instance it came from, and additionally with the node name on node, virtual machine and container entities and with the guest id on virtual machine and container entities. The standard location annotations SHALL point at the instance's base URL.

#### Scenario: Annotations of a container

- **WHEN** a container with id `201` on node `pve2` of the instance at `https://pve.example.com:8006` is ingested
- **THEN** its entity carries `proxmox.com/instance: pve.example.com:8006`, `proxmox.com/node: pve2` and `proxmox.com/vmid: "201"`

### Requirement: Entities relate to their enabled parent

The system SHALL declare a `dependsOn` relation from a virtual machine or container to the node it runs on, and from a node to its instance. A relation SHALL only be declared when the parent's type is enabled; when `nodes` is disabled and `instances` is enabled, virtual machines and containers SHALL depend on the instance instead.

#### Scenario: All types are enabled

- **WHEN** all four options are `true`
- **THEN** each virtual machine and container depends on its node, and each node depends on its instance

#### Scenario: Nodes are disabled

- **WHEN** `vms` and `instances` are `true` and `nodes` is not
- **THEN** each virtual machine depends on its instance

#### Scenario: Only guests are enabled

- **WHEN** `vms` is `true` and neither `nodes` nor `instances` is
- **THEN** virtual machine entities declare no `dependsOn` relation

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

### Requirement: Proxmox tags become entity tags

The system SHALL copy the tags assigned to a virtual machine or container in Proxmox to `metadata.tags` of its entity, converted to valid catalog tags. A tag that cannot be converted SHALL be dropped without failing the refresh.

#### Scenario: Tagged guest

- **WHEN** a virtual machine carries the Proxmox tags `Production` and `web`
- **THEN** its entity has the tags `production` and `web`

### Requirement: The catalog is refreshed on a schedule

The system SHALL refresh the entities of every connection periodically according to `catalog.providers.proxmox.schedule`, and SHALL use a default schedule when that option is absent. After a successful refresh the catalog SHALL contain exactly the enabled objects the instance currently reports: new objects are added, and objects that no longer exist are removed.

#### Scenario: A guest is deleted in Proxmox

- **WHEN** a virtual machine is destroyed in Proxmox
- **THEN** its entity is removed from the catalog with the next refresh

#### Scenario: Default schedule

- **WHEN** no `schedule` is configured and at least one type is enabled
- **THEN** the catalog is refreshed every 30 minutes

#### Scenario: Refreshes do not change unchanged entities

- **WHEN** two consecutive refreshes read an unchanged inventory
- **THEN** the emitted entities are identical, regardless of the current power state or resource usage of the guests

### Requirement: A failing instance does not affect the others

The system SHALL refresh each connection independently. When the inventory of a connection cannot be read, the entities previously ingested from that connection SHALL be kept unchanged, the failure SHALL be logged with the connection title, and the refresh of the other connections SHALL proceed. Logged failures SHALL NOT contain secret material.

#### Scenario: One of two instances is unreachable

- **WHEN** two connections are configured and one instance does not respond during a refresh
- **THEN** the entities of the reachable instance are updated
- **AND** the entities of the unreachable instance stay in the catalog as they were
- **AND** an error naming the unreachable connection is logged

#### Scenario: Credentials are rejected

- **WHEN** an instance rejects the configured credentials
- **THEN** the logged error names the connection and does not contain the token secret or password

#### Scenario: Credentials see only part of the inventory

- **WHEN** the credentials are permitted to see only some virtual machines
- **THEN** exactly those virtual machines are ingested and the refresh succeeds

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
