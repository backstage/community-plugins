# console-links Specification

## Purpose

Defines the direct links from the Backstage views to the console of a Proxmox VE virtual machine or container and to the shell of a node in the Proxmox web interface: when the backend provides such an address and how the frontend offers it.

## Requirements

### Requirement: Details carry the console address

The details of a running virtual machine or container that is not a template SHALL carry the address of its console page in the web interface of its instance, and the details of a node that is not offline the address of its shell. The address SHALL name the node the object is on at that moment. Other guests and offline nodes SHALL carry no console address. Deriving the address SHALL NOT cost a request to Proxmox.

#### Scenario: Running virtual machine

- **WHEN** the details of the running virtual machine 101 `web-01` on node `pve1` of `https://pve.example.com:8006` are read
- **THEN** they carry the address `https://pve.example.com:8006/?console=kvm&novnc=1&vmid=101&vmname=web-01&node=pve1&resize=off&cmd=`

#### Scenario: Running container

- **WHEN** the details of the running container 201 `cache-01` on node `pve1` are read
- **THEN** they carry an address with `console=lxc`, `xtermjs=1`, `vmid=201` and `node=pve1`

#### Scenario: Node

- **WHEN** the details of the node `pve1`, which is not offline, are read
- **THEN** they carry an address with `console=shell`, `xtermjs=1` and `node=pve1`

#### Scenario: Nothing to connect to

- **WHEN** the details of a stopped or paused guest, a template or an offline node are read
- **THEN** they carry no console address

#### Scenario: Unusual names

- **WHEN** the name of a guest or node contains characters that have a meaning in an address
- **THEN** they are escaped in the console address

### Requirement: The views link to the console

The entity card, the "Proxmox" tab and the guest and node pages of the Proxmox page SHALL show a link "Open console" for a guest and "Open shell" for a node whenever the details carry a console address, next to the link to the Proxmox web interface, and SHALL show no such link otherwise. The link SHALL open in a new browser tab and SHALL NOT give the opened page access to the Backstage page.

#### Scenario: Running guest on the tab

- **WHEN** the "Proxmox" tab of a running virtual machine is shown
- **THEN** it has a link "Open console" to the console address that opens in a new tab

#### Scenario: Opened member of a group

- **WHEN** a running guest is opened from the table of a guest group
- **THEN** its view has the link "Open console"

#### Scenario: Node

- **WHEN** the card of an online node is shown
- **THEN** it has a link "Open shell"

#### Scenario: Stopped guest

- **WHEN** a view shows a stopped guest
- **THEN** it has no console link and still has the link to the Proxmox web interface
