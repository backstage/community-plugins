# guest-groups Specification

## Purpose

Defines how a catalog entity refers to several Proxmox VE virtual machines and containers at once, by a list of ids or by a tag or pool selector, what the backend returns for such a guest group and its members, and how the entity views and the inventory present it.

## Requirements

### Requirement: An entity can name several guests

The system SHALL treat a `proxmox.com/vmid` annotation that holds several ids separated by commas as a reference to all of these virtual machines and containers, a guest group. Whitespace around ids SHALL be ignored and repeated ids SHALL count once. An annotation with exactly one id SHALL refer to that single guest as before. Every id SHALL be a positive integer; otherwise the annotation SHALL be rejected as invalid.

#### Scenario: List of ids

- **WHEN** an entity is annotated with `proxmox.com/vmid: "101, 102,201"`
- **THEN** the entity refers to a group of the guests 101, 102 and 201

#### Scenario: Single id is not a group

- **WHEN** an entity is annotated with `proxmox.com/vmid: "101"`
- **THEN** the entity refers to guest 101 and its details are those of a single virtual machine or container

#### Scenario: Invalid entry

- **WHEN** an entity is annotated with `proxmox.com/vmid: "101, web"`
- **THEN** reading its details fails with an input error that names the annotation and the invalid value

### Requirement: An entity can select guests by tag and pool

An entity with a `proxmox.com/tag` or `proxmox.com/pool` annotation and without `proxmox.com/vmid` SHALL refer to a guest group whose members are selected on every read. A guest SHALL match a tag annotation when it has at least one of its comma-separated tags, compared without regard to case, and a pool annotation when it belongs to that pool; with both it SHALL match both. Templates SHALL NOT be selected. Ids SHALL take precedence over selectors, and selectors over `proxmox.com/node`.

#### Scenario: Tag selector

- **WHEN** an entity is annotated with `proxmox.com/tag: shop` and the instance has the guests 101 and 201 tagged `shop` and guest 102 tagged `db`
- **THEN** the group consists of the guests 101 and 201

#### Scenario: Several tags

- **WHEN** an entity is annotated with `proxmox.com/tag: "shop, db"`
- **THEN** the group consists of every guest that has the tag `shop` or the tag `db`

#### Scenario: Pool selector

- **WHEN** an entity is annotated with `proxmox.com/pool: pool-prod`
- **THEN** the group consists of the guests that belong to the pool `pool-prod`

#### Scenario: Tag and pool

- **WHEN** an entity is annotated with `proxmox.com/tag: shop` and `proxmox.com/pool: pool-prod`
- **THEN** the group consists of the guests that are tagged `shop` and belong to `pool-prod`

#### Scenario: Membership follows Proxmox

- **WHEN** a guest receives the tag an entity selects
- **THEN** the next read of the entity's details includes that guest without a change to the entity

#### Scenario: Ids win over selectors

- **WHEN** an entity is annotated with `proxmox.com/vmid: "101"` and `proxmox.com/tag: shop`
- **THEN** the entity refers to guest 101 only

### Requirement: A group belongs to one instance

The system SHALL look for the members of a group on a single Proxmox instance, chosen by the `proxmox.com/instance` annotation with the same rules as for a single guest: the only configured connection when the annotation is absent, and an error that asks for the annotation when several connections are configured.

#### Scenario: Several connections without instance

- **WHEN** an entity with `proxmox.com/tag: shop` and no `proxmox.com/instance` is read while two connections are configured
- **THEN** the request fails with an error stating that the entity has to name an instance

### Requirement: Group details list the members and their totals

The entity details endpoint SHALL answer for a guest group with an object of the kind `guests`: the instance, how the group is defined, the members sorted by id with status, node, tags and usage, the number of running members, the totals of CPU count, memory and disk, the CPU usage of the running members weighted by CPU count, and the named ids that do not exist. A group without members SHALL be an empty list, not an error.

#### Scenario: Members and totals

- **WHEN** the details of a group with a running guest (2 CPUs at 50 %, 1 of 2 GiB memory) and a stopped guest (2 CPUs, 2 GiB memory) are read
- **THEN** the response lists both guests, reports 1 running of 2, 4 CPUs, memory of 1 GiB used of 4 GiB, and a CPU usage of 50 %

#### Scenario: Named id does not exist

- **WHEN** an entity names the ids 101 and 999 and only 101 exists
- **THEN** the response lists guest 101 and reports 999 as missing

#### Scenario: Selector matches nothing

- **WHEN** an entity selects the tag `nothing` and no guest has it
- **THEN** the response is a group with no members

#### Scenario: Guests on several nodes

- **WHEN** the members of a group run on different nodes of a cluster
- **THEN** each member is listed with the node it currently runs on

### Requirement: Members of a group can be read individually

The system SHALL expose read-only endpoints that take an entity reference and a guest id and return that guest's full details and its usage history of the last hour. They SHALL answer only when the catalog returns the entity to the caller and the guest currently is a member of the entity's group, and SHALL fail with a not-found error otherwise. They SHALL reject requests without user credentials and SHALL NOT require the inventory permission.

#### Scenario: Member details

- **WHEN** a signed-in user requests guest 102 of an entity whose group consists of 101 and 102
- **THEN** the response has the details of guest 102, including its configuration

#### Scenario: Guest is not a member

- **WHEN** a user requests guest 300 of an entity whose group consists of 101 and 102
- **THEN** the request fails with a not-found error and nothing about guest 300 is returned

#### Scenario: Entity refers to a single guest

- **WHEN** a member endpoint is called for an entity that refers to a single guest, a node or an instance
- **THEN** the request fails with a not-found error

#### Scenario: Entity not readable

- **WHEN** a user requests a member of an entity the catalog does not return to that user
- **THEN** the request fails with a not-found error and no request is sent to Proxmox

### Requirement: The usage history of a group adds up its members

The system SHALL answer the entity usage history endpoint for a guest group with one series for the last hour in which CPU count, memory, disk and the network and disk I/O rates are the sums over the members and the CPU usage is weighted by the members' CPU count. Members whose history cannot be read SHALL be left out and named in the response.

#### Scenario: Two members

- **WHEN** the usage history of a group with two running guests is read
- **THEN** each point holds the sum of both guests' memory use and network rates for that minute

#### Scenario: One member without history

- **WHEN** the history of one of three members cannot be read
- **THEN** the series covers the other two and the response names the member that is missing

### Requirement: The entity views show a group

The card and the "Proxmox" tab SHALL also appear on entities with a `proxmox.com/tag` or `proxmox.com/pool` annotation. For a group the card SHALL show how it is defined, the number of members and of running members, and CPU, memory and disk over all members as usage bars. The tab SHALL add usage graphs over all members and a table of the members. Missing ids SHALL be pointed out, and an empty group SHALL be explained, not shown as an error.

#### Scenario: Card of a group

- **WHEN** the Overview tab of an entity annotated with `proxmox.com/tag: shop` is opened and three guests match, two of them running
- **THEN** the card is titled with the selector, shows "3 guests, 2 running" and bars for CPU, memory and disk

#### Scenario: Tab of a group

- **WHEN** the "Proxmox" tab of that entity is opened
- **THEN** it shows the summary, the usage graphs of the group and a table with the three guests

#### Scenario: Missing id

- **WHEN** the entity names an id that does not exist
- **THEN** the views state which id was not found and show the other members

#### Scenario: Empty group

- **WHEN** no guest matches the selector
- **THEN** the views state that no virtual machine or container matches and name the selector

### Requirement: A member can be opened from the group

The tab SHALL let the user open a member from the table and SHALL then show that guest's full details and usage graphs, as for an entity that refers to that guest alone, together with a way back to the group. Which member is open SHALL be part of the page address, so that the view of a member can be linked and survives a reload.

#### Scenario: Open a member

- **WHEN** the user selects guest 102 in the table of a group
- **THEN** the tab shows the status, usage graphs, settings, disks, network devices and configuration of guest 102, and a link back to all guests

#### Scenario: Member address

- **WHEN** the address of an opened member is loaded in a new browser tab
- **THEN** the "Proxmox" tab opens with that member

#### Scenario: Member left the group

- **WHEN** the opened guest no longer belongs to the group
- **THEN** the tab states that the guest is not part of this entity and offers the way back to the group

### Requirement: The inventory links guests to group entities

The inventory SHALL list, for every virtual machine and container, also the entities whose id list or tag and pool selector includes that guest, with the same rules as the group itself.

#### Scenario: Guest selected by tag

- **WHEN** the inventory is read and an entity the user may read selects the tag `shop`
- **THEN** every guest tagged `shop` on that entity's instance lists the entity

#### Scenario: Guest named in a list

- **WHEN** an entity names the ids 101 and 102
- **THEN** both guests list the entity in the inventory
