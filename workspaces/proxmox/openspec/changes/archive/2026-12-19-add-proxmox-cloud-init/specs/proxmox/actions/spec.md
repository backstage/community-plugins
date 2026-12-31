# Spec Delta

## ADDED Requirements

### Requirement: The VM configuration action sets up cloud-init

The action `proxmox:update-vm-config` SHALL accept the optional inputs `ciuser`, `sshKeys`, `ipconfig0`, `nameserver`, `searchdomain` and `agent`, and SHALL apply those that are given with the other changes. `sshKeys` SHALL be one or more public keys, one per line, which the action sends in the encoding Proxmox requires. `agent` SHALL enable or disable the QEMU guest agent option. The action SHALL NOT accept a password.

#### Scenario: Keys, user and network

- **WHEN** the action is invoked with `ciuser: deploy`, two public keys and `ipconfig0: ip=dhcp`
- **THEN** Proxmox is asked to set `ciuser`, `ipconfig0` and `sshkeys`, the keys percent-encoded with one key per line

#### Scenario: Only cloud-init

- **WHEN** the action is invoked with nothing but `sshKeys`
- **THEN** it is accepted as a change

#### Scenario: Guest agent

- **WHEN** the action is invoked with `agent: true`
- **THEN** Proxmox is asked to set `agent` to `1`

#### Scenario: Something that is not a public key

- **WHEN** `sshKeys` contains a line that is not a public key, such as a private key header
- **THEN** the action fails before anything is sent to Proxmox

### Requirement: Action — wait for guest addresses

The system SHALL register a read-only action `proxmox:wait-for-guest-addresses` with the inputs `node`, `vmid`, `type` (`vm`, the default, or `container`) and `timeoutSeconds` (default 300). It SHALL ask Proxmox every five seconds for the network interfaces of the guest until an address is reported that is neither loopback nor link-local, and SHALL return `ipAddress` (IPv4 when there is one), `ipAddresses` and the `connectionTitle`.

#### Scenario: Address after a while

- **WHEN** the guest agent does not answer twice and then reports `10.0.0.5/24` and `fe80::1/64`
- **THEN** the action returns `ipAddress: 10.0.0.5` and `ipAddresses: [10.0.0.5]`

#### Scenario: Only IPv6

- **WHEN** the guest reports the global address `2001:db8::5/64` and no IPv4 address
- **THEN** `ipAddress` is `2001:db8::5`

#### Scenario: Container

- **WHEN** `type` is `container`
- **THEN** the interfaces of the container are read, without the guest agent

#### Scenario: Timeout

- **WHEN** no address is reported within the timeout
- **THEN** the action fails with an error that names the guest and says what it needs, for a virtual machine the guest agent

#### Scenario: Not permitted

- **WHEN** Proxmox refuses the request
- **THEN** the action fails at once with that error

#### Scenario: Dry run

- **WHEN** a dry run hands the action the placeholder a skipped creating step leaves as `node`
- **THEN** the action succeeds without asking Proxmox
