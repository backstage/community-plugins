# entity-views Specification

## Purpose

Defines how the Proxmox details of a catalog entity are presented on its entity page in a Backstage app built on the new frontend system: where the views appear, what they show for each kind of Proxmox object, and how they behave while loading and on failure.

## Requirements

### Requirement: The plugin installs through the new frontend system

The frontend plugin SHALL be a new frontend system plugin that contributes its views as extensions, so that installing the package in an app with feature discovery is sufficient. It SHALL NOT require changes to app code and SHALL NOT provide components for the legacy frontend system.

#### Scenario: Installed in an app

- **WHEN** the package is added to an app that discovers its features, and the Proxmox backend plugin is installed
- **THEN** the Proxmox card and tab appear on matching entity pages without further wiring

#### Scenario: Adopter disables an extension

- **WHEN** an adopter disables the card or the tab in the app configuration
- **THEN** that extension no longer appears and the other one keeps working

### Requirement: Views appear on entities with Proxmox annotations

The card and the tab SHALL appear on every entity that carries at least one of the annotations `proxmox.com/instance`, `proxmox.com/node` or `proxmox.com/vmid`, regardless of the entity's kind or how it was created, and SHALL NOT appear on other entities.

#### Scenario: Ingested resource

- **WHEN** the entity page of a `Resource` created by the Proxmox catalog module is opened
- **THEN** the Overview shows the Proxmox card and the page has a "Proxmox" tab

#### Scenario: Hand-annotated component

- **WHEN** the entity page of a `Component` with `proxmox.com/vmid: "101"` is opened
- **THEN** the Overview shows the Proxmox card and the page has a "Proxmox" tab

#### Scenario: Entity without annotations

- **WHEN** the entity page of an entity without any of these annotations is opened
- **THEN** neither the card nor the tab is present

### Requirement: The card summarizes the object

The Overview card SHALL show the kind of object, its name, the connection it belongs to, its current status and its key facts, a link to the object in the Proxmox web interface and a way to open the "Proxmox" tab.

#### Scenario: Card of a virtual machine

- **WHEN** the card is shown for a running virtual machine
- **THEN** it shows that it is a virtual machine, its name and id, the node, the status "running", CPU and memory with current usage, and the uptime

#### Scenario: Card of a container

- **WHEN** the card is shown for a stopped container
- **THEN** it shows that it is a container, its name and id, the node, the status "stopped" and its configured CPU and memory

#### Scenario: Card of a node

- **WHEN** the card is shown for a node
- **THEN** it shows the node name, whether it is online, its CPU and memory usage, its uptime and the number of virtual machines and containers on it

#### Scenario: Card of an instance

- **WHEN** the card is shown for an instance
- **THEN** it shows the connection title, the Proxmox VE version, the number of nodes and how many are online, and the number of virtual machines and containers

### Requirement: The tab shows all details of a virtual machine or container

For a guest the "Proxmox" tab SHALL show its status and resource usage, its general settings, its disks or mount points, its network devices, and a complete list of every configuration key and value that Proxmox reports.

#### Scenario: Virtual machine with two disks and one network device

- **WHEN** the tab is opened for such a virtual machine
- **THEN** it lists both disks with storage and size, the network device with model, MAC address and bridge, and every configuration key including ones the plugin has no dedicated place for

#### Scenario: Template

- **WHEN** the guest is a template
- **THEN** the tab marks it as a template

### Requirement: The tab shows all details of a node

For a node the "Proxmox" tab SHALL show its status, versions, CPU model, usage of CPU, memory, swap and root filesystem, load and uptime, and a table of the virtual machines and containers on it.

#### Scenario: Guests of a node

- **WHEN** the tab is opened for a node with three guests
- **THEN** the table lists the three guests with id, name, type and status

#### Scenario: Offline node

- **WHEN** the node is offline
- **THEN** the tab shows the status "offline" and its guests, and marks the unavailable figures as unavailable instead of showing zero

### Requirement: The tab shows the details of an instance

For an instance the "Proxmox" tab SHALL show the connection title, the version, the cluster name when there is one, the guest counts and a table of its nodes with status and usage.

#### Scenario: Cluster with three nodes

- **WHEN** the tab is opened for a cluster instance
- **THEN** it shows the cluster name and a table with the three nodes and their status

### Requirement: Values are shown in readable units

Sizes SHALL be shown in binary units, usage as used and total with a percentage, and durations as days, hours and minutes. Values Proxmox does not report SHALL be shown as unavailable rather than as zero.

#### Scenario: Memory usage

- **WHEN** a guest uses 1073741824 of 4294967296 bytes of memory
- **THEN** the views show "1 GiB of 4 GiB" and 25 %

### Requirement: Details are loaded on demand and can be refreshed

The views SHALL load the details when they are shown, SHALL show a loading placeholder until the first result arrives, SHALL offer a refresh control, and SHALL refresh automatically while they are visible: the "Proxmox" tab every 5 seconds, the Overview card every 30 seconds. While refreshing, the last result SHALL stay visible.

#### Scenario: First load

- **WHEN** the card is rendered and the details have not arrived yet
- **THEN** a placeholder is shown in place of the values

#### Scenario: Manual refresh

- **WHEN** the user activates the refresh control
- **THEN** the details are read again and the values update without the view being emptied in between

#### Scenario: Tab refreshes quickly

- **WHEN** the "Proxmox" tab has been visible for 5 seconds
- **THEN** the details are read again

#### Scenario: Card refreshes slowly

- **WHEN** the Overview card has been visible for 5 seconds
- **THEN** the details have not been read again

### Requirement: Failures are explained in place

When the details cannot be read, the views SHALL show a message in place of the values that states the reason reported by the backend, and SHALL keep the rest of the entity page working. A refresh SHALL retry.

#### Scenario: Guest no longer exists

- **WHEN** the annotated guest was deleted in Proxmox
- **THEN** the card and the tab state that the guest was not found on the connection

#### Scenario: Several connections and no instance annotation

- **WHEN** the backend reports that the entity must name an instance
- **THEN** the views show that message, including the available connections

#### Scenario: Backend plugin not installed

- **WHEN** the Proxmox backend plugin does not answer
- **THEN** the views show an error instead of loading forever

### Requirement: Views use Backstage UI

The views SHALL be built from Backstage UI components and SHALL follow the app's Backstage UI theme in light and dark mode.

#### Scenario: Dark mode

- **WHEN** the app is switched to dark mode
- **THEN** the card and the tab follow the dark theme without unreadable or unthemed parts
