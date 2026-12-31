# guest-info Specification

## Purpose

Defines how the Proxmox plugins obtain and show what a virtual machine or container reports from the inside: its network interfaces with their IP addresses and, where the QEMU guest agent provides it, its hostname and operating system.

## Requirements

### Requirement: Guest information is read next to the details

The system SHALL expose read-only endpoints that return the guest information of the guest a catalog entity refers to, of a guest of an entity's guest group, and of a guest addressed by instance and id. Each SHALL have the access rules of the details endpoint for the same address: catalog access for an entity, membership for a group member, the `proxmox.inventory.read` permission for an address. They SHALL only issue read requests to Proxmox.

#### Scenario: By entity

- **WHEN** a signed-in user requests the guest information of an entity annotated with `proxmox.com/vmid: "101"`
- **THEN** the response describes guest 101

#### Scenario: Entity is not a guest

- **WHEN** guest information is requested for an entity that refers to a node, an instance or a group as a whole
- **THEN** the request fails with an input error

#### Scenario: Guest outside the group

- **WHEN** guest information is requested for guest 300 through an entity whose group consists of 101 and 102
- **THEN** the request fails with a not-found error

#### Scenario: By address without the permission

- **WHEN** a user without `proxmox.inventory.read` requests guest information by instance and id
- **THEN** the request fails with a not-allowed error and nothing is asked of Proxmox

### Requirement: Interfaces and addresses of a running guest

For a running guest the response SHALL list its network interfaces, each with its name, its hardware address when known, and its IP addresses with their prefix length. For a virtual machine they SHALL come from the QEMU guest agent, for a container from Proxmox. The loopback interface SHALL be left out.

#### Scenario: Virtual machine with agent

- **WHEN** the agent of a running virtual machine reports `eth0` with `10.0.0.5/24` and `fe80::1/64`, and `lo`
- **THEN** the response lists `eth0` with both addresses and does not list `lo`

#### Scenario: Container

- **WHEN** Proxmox reports the interface `eth0` of a running container with the address `10.0.0.7/24`
- **THEN** the response lists `eth0` with `10.0.0.7/24`

### Requirement: Hostname and operating system from the agent

For a running virtual machine whose agent answers, the response SHALL additionally carry the hostname, the name and version of the operating system and the kernel release, each when the agent reports it. A part the agent does not answer SHALL be absent and SHALL NOT fail the response.

#### Scenario: Agent reports everything

- **WHEN** the agent reports the hostname `web-01`, the operating system `Debian GNU/Linux 12 (bookworm)` and the kernel `6.1.0-18-amd64`
- **THEN** the response carries these three values

#### Scenario: Operating system is not reported

- **WHEN** the agent answers the interfaces and fails for the operating system
- **THEN** the response carries the interfaces and no operating system

### Requirement: Missing information is explained

When there is nothing to report, the response SHALL be successful, SHALL carry no interfaces, and SHALL state the reason: the guest is not running; the QEMU guest agent is not enabled for the virtual machine; the agent is enabled but does not answer; or the Proxmox connection is not permitted to ask. No request SHALL be sent to the agent of a guest that is not running or whose agent is not enabled.

#### Scenario: Stopped guest

- **WHEN** guest information of a stopped guest is requested
- **THEN** the response states that the guest is not running

#### Scenario: Agent not enabled

- **WHEN** the configuration of a running virtual machine does not enable the agent
- **THEN** the response states that the QEMU guest agent is not enabled, and the agent is not asked

#### Scenario: Agent does not answer

- **WHEN** the agent is enabled and Proxmox reports that it is not running
- **THEN** the response states that the agent does not answer

#### Scenario: Not permitted

- **WHEN** Proxmox rejects the request to the agent for lack of privileges
- **THEN** the response states that the connection is not permitted to ask the guest agent, without secrets

### Requirement: The views show the guest system

The "Proxmox" tab of a guest, the view of an opened member of a guest group and the guest page of the Proxmox page SHALL show a "Guest system" card with hostname, operating system, kernel and the interfaces with their addresses, or the stated reason why there is nothing to show. The entity card SHALL list the IP addresses of a running guest, without link-local addresses. The guest information SHALL be loaded separately from the details, and its failure SHALL NOT affect the rest of the view.

#### Scenario: Tab of a virtual machine with agent

- **WHEN** the tab of a running virtual machine whose agent answers is shown
- **THEN** the "Guest system" card shows hostname, operating system, kernel and its interfaces with their addresses

#### Scenario: Agent not enabled

- **WHEN** the agent is not enabled
- **THEN** the card states that the QEMU guest agent is not enabled for this virtual machine

#### Scenario: Entity card

- **WHEN** the Overview card of a running guest with the addresses `10.0.0.5/24` and `fe80::1/64` is shown
- **THEN** it lists `10.0.0.5` under "IP addresses"

#### Scenario: Guest information cannot be read

- **WHEN** the request for the guest information fails
- **THEN** the card says so and status, graphs and configuration are shown as before
