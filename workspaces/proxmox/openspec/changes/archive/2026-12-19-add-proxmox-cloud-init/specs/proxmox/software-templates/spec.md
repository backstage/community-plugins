# Spec Delta

## ADDED Requirements

### Requirement: The virtual machine request sets up access

The "Request a virtual machine" template SHALL ask for a user, public SSH keys and the network configuration of the machine, all optional, and SHALL apply them through cloud-init together with the size. It SHALL NOT ask for a password.

#### Scenario: Keys given

- **WHEN** the requester enters a user and a public key
- **THEN** the cloned machine is configured with that user and key

#### Scenario: Nothing given

- **WHEN** the requester leaves user, keys and network empty
- **THEN** no cloud-init setting is sent, and the machine is created as before

### Requirement: The virtual machine request reports the address

The "Request a virtual machine" template SHALL offer to wait for the address of the machine. When the requester starts the machine and asks for it, the template SHALL wait for the address and show it in its result; otherwise it SHALL NOT wait.

#### Scenario: Started and waited for

- **WHEN** the requester chooses to start the machine and to wait for its address
- **THEN** the result shows the IP address the machine reports

#### Scenario: Not started

- **WHEN** the machine is not started
- **THEN** the template does not wait, and the result says that there is no address yet
