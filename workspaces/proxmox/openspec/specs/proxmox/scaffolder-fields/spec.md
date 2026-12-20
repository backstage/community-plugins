# proxmox/scaffolder-fields Specification

## Purpose

Form fields for scaffolder templates that let a user pick Proxmox connections, nodes, virtual machines, containers, guest templates, storages, resource pools and container OS templates from what Proxmox has, instead of typing their names and ids.

## Requirements

### Requirement: The frontend plugin provides form fields for the scaffolder

The frontend plugin SHALL provide the scaffolder form fields `ProxmoxConnectionPicker`, `ProxmoxNodePicker`, `ProxmoxVmPicker`, `ProxmoxContainerPicker`, `ProxmoxTemplatePicker`, `ProxmoxStoragePicker`, `ProxmoxPoolPicker` and `ProxmoxOsTemplatePicker` as extensions, available to templates once the plugin is installed. Each SHALL offer its options from the inventory API with the credentials of the user, and SHALL be searchable.

#### Scenario: Installed with the plugin

- **WHEN** an app has the scaffolder and the Proxmox frontend plugin
- **THEN** a template can use `ui:field: ProxmoxNodePicker` without further setup

#### Scenario: Connections

- **WHEN** two connections are configured and a form shows a `ProxmoxConnectionPicker`
- **THEN** it offers both by title, and the pick yields the title

#### Scenario: Kinds of guests

- **WHEN** an instance has a virtual machine, a container and a virtual machine template
- **THEN** the virtual machine picker offers only the first, the container picker only the second and the template picker only the third

#### Scenario: What an option shows

- **WHEN** a guest picker lists a guest
- **THEN** the option shows its name, its VMID, its node and, with several connections, its connection

### Requirement: Node and guest pickers can be narrowed by the template

The node picker SHALL offer the nodes of all connections unless narrowed. `ui:options.connection` SHALL narrow it to the connection with that title or host, and `ui:options.connectionField` to the connection chosen in the form field of that name. The guest pickers SHALL take the same two options and, for the node, `node` and `nodeField`. While a field that is followed is empty, the picker SHALL not be narrowed by it. A pick that the narrowing no longer offers SHALL be cleared.

#### Scenario: All nodes

- **WHEN** a node picker has no options and two connections have three nodes
- **THEN** it offers the three nodes, each with its connection

#### Scenario: Fixed connection

- **WHEN** a node picker has `connection: Homelab`
- **THEN** it offers the nodes of Homelab only

#### Scenario: Following another field

- **WHEN** a node picker has `connectionField: connection` and the user picks "Office" in that field
- **THEN** it offers the nodes of Office only

#### Scenario: The followed field changes

- **WHEN** a node of Homelab is picked and the user then changes the followed field to "Office"
- **THEN** the pick is cleared

#### Scenario: Guests of a node

- **WHEN** a virtual machine picker has `nodeField: node` and the user picked the node `pve1`
- **THEN** it offers the virtual machines on `pve1` only

### Requirement: Guests can be narrowed by tag and pool

The guest pickers SHALL take `ui:options.tags`, a list, and offer only the guests with at least one of those tags, without regard to case. They SHALL take `ui:options.pool` and offer only the guests of that resource pool, and `ui:options.poolField` to follow the pool chosen in another field. The template picker SHALL take `ui:options.guestType`, `vm` or `container`, and offer only the templates of that type.

#### Scenario: Tags

- **WHEN** a container picker has `tags: [dev, test]`
- **THEN** it offers the containers tagged `dev` or `Test`, and no others

#### Scenario: Pool

- **WHEN** a virtual machine picker has `pool: team-a`
- **THEN** it offers the virtual machines of the pool `team-a` only

#### Scenario: Templates to clone a virtual machine from

- **WHEN** a template picker has `guestType: vm`
- **THEN** it offers the virtual machine templates, and no container template

#### Scenario: Following a pool field

- **WHEN** a virtual machine picker has `poolField: pool` and the user picks `team-b` in that field
- **THEN** it offers the virtual machines of `team-b` only

### Requirement: Storages, pools and OS templates can be picked

The storage picker SHALL offer the storages and take `ui:options.content`, a list, to offer only those that hold one of the given kinds of content. The pool picker SHALL offer the resource pools. The OS template picker SHALL offer the container templates and take `storage` and `storageField` to narrow them to one storage. All three SHALL take `connection` and `connectionField`; the storage and OS template pickers SHALL take `node` and `nodeField` and then offer what that node has.

#### Scenario: Storage for containers

- **WHEN** a storage picker has `content: [rootdir]`
- **THEN** it offers the storages that hold container volumes, and not one that only holds backups

#### Scenario: Storages of a node

- **WHEN** a storage picker follows a node field and `pve1` is picked
- **THEN** it offers the local storages of `pve1` and the shared storages `pve1` has

#### Scenario: Pools of a connection

- **WHEN** a pool picker has `connection: Homelab`
- **THEN** it offers the pools of Homelab only

#### Scenario: OS templates

- **WHEN** an OS template picker follows a node field and `pve1` is picked
- **THEN** it offers the templates on the storages `pve1` has, each with its storage

### Requirement: A pick yields what the action takes, or the whole address

With `type: string` a picker SHALL yield the connection title, node name, storage name, pool id or the volume id of an OS template, and with `type: number` a guest picker SHALL yield the VMID. With `type: object` it SHALL yield the address: `connection` and `node` for a node; with `vmid` and `name` for a guest; `connection` with `storage`, with `pool`, or with `storage` and `volid`.

#### Scenario: Plain node

- **WHEN** a node picker of `type: string` is used to pick `pve1`
- **THEN** the form value is `pve1`

#### Scenario: Guest with its address

- **WHEN** a virtual machine picker of `type: object` is used to pick `web-01` (101) on `pve1` of Homelab
- **THEN** the form value has the connection `Homelab`, the node `pve1`, the VMID `101` and the name `web-01`

#### Scenario: OS template

- **WHEN** an OS template picker of `type: string` is used to pick a Debian template on the storage `local`
- **THEN** the form value is its volume id, as `proxmox:create-container` takes it

#### Scenario: Required

- **WHEN** a picker is required and nothing is picked
- **THEN** the form does not proceed

### Requirement: A picker that cannot read the inventory still takes a value

When its list cannot be read — the user lacks `proxmox.inventory.read`, or the backend fails — a picker of a plain type SHALL say why and SHALL let the user type the value instead. An instance that could not be read SHALL be named, and the options of the others SHALL be offered.

#### Scenario: Not allowed

- **WHEN** a user without `proxmox.inventory.read` opens a form with a node picker
- **THEN** the field says that the inventory may not be read, and takes a node name as text

#### Scenario: One instance down

- **WHEN** one of two instances cannot be reached
- **THEN** the picker offers the nodes of the other and says which instance is missing
